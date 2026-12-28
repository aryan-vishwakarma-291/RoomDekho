import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import express from 'express'
import mongoose from 'mongoose'
import { createEnquiryController } from '../src/controllers/enquiryController.js'
import { createVerifyFirebaseToken } from '../src/middleware/auth.js'
import { createAttachUser, requireRole } from '../src/middleware/authorization.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { ACTIVE_ENQUIRY_STATUSES, Enquiry, serializeEnquiry } from '../src/models/Enquiry.js'
import {
  parseEnquiryListQuery,
  validateCreateEnquiryBody,
  validateUpdateEnquiryStatusBody,
} from '../src/utils/enquiryValidation.js'

function createInMemoryListingModel(seedListings = [], usersById = {}) {
  const store = seedListings.map((item) => ({ ...item }))

  const populateOwner = (doc) => {
    if (!doc) return null
    const owner = usersById[String(doc.ownerId)]
    if (!owner) return doc
    return {
      ...doc,
      ownerId: {
        _id: owner._id,
        fullName: owner.fullName,
        city: owner.city || '',
        avatarUrl: owner.avatarUrl || '',
      },
    }
  }

  return {
    getById: (id) => store.find((item) => String(item._id) === String(id)) || null,
    findOne(filter = {}) {
      const match =
        store.find(
          (item) =>
            String(item._id) === String(filter._id) &&
            (!filter.moderationStatus ||
              item.moderationStatus === filter.moderationStatus),
        ) || null
      return {
        async populate() {
          return populateOwner(match)
        },
        then(resolve, reject) {
          return Promise.resolve(match).then(resolve, reject)
        },
      }
    },
  }
}

function matchesEnquiryFilter(doc, filter = {}) {
  for (const [key, cond] of Object.entries(filter)) {
    const val = doc[key]
    if (cond && typeof cond === 'object' && !Array.isArray(cond) && '$in' in cond) {
      if (!cond.$in.includes(val)) return false
    } else if (String(val) !== String(cond)) {
      return false
    }
  }
  return true
}

function createInMemoryEnquiryModel(seedEnquiries = [], listingModel = null, usersById = {}) {
  const store = seedEnquiries.map((item) => ({ ...item }))
  let simulateRace11000 = false
  let simulateUpdate11000 = false
  let simulateUpdateConflict = false

  function populateDoc(doc, fields) {
    if (!doc) return null
    const copy = { ...doc }
    if (fields.includes('listingId') && listingModel) {
      const listing = listingModel.getById(doc.listingId)
      copy.listingId = listing ? { ...listing } : null
    }
    if (fields.includes('ownerId')) {
      const owner = usersById[String(doc.ownerId)]
      if (owner) {
        copy.ownerId = {
          _id: owner._id,
          fullName: owner.fullName,
          city: owner.city || '',
          avatarUrl: owner.avatarUrl || '',
        }
      }
    }
    if (fields.includes('renterId')) {
      const renter = usersById[String(doc.renterId)]
      if (renter) {
        copy.renterId = {
          _id: renter._id,
          fullName: renter.fullName,
          city: renter.city || '',
          avatarUrl: renter.avatarUrl || '',
        }
      }
    }
    return copy
  }

  function makeQuery(items, isSingle = false) {
    let result = [...items]
    const populateFields = []
    let skipCount = 0
    let limitCount = null

    const execute = async () => {
      if (isSingle) {
        const one = result[0] || null
        return one ? populateDoc(one, populateFields) : null
      }
      const end = limitCount === null ? undefined : skipCount + limitCount
      return result.slice(skipCount, end).map((doc) => populateDoc(doc, populateFields))
    }

    const chain = {
      sort(spec = {}) {
        const entries = Object.entries(spec)
        result.sort((a, b) => {
          for (const [field, dir] of entries) {
            const av = a[field] instanceof Date ? a[field].getTime() : a[field]
            const bv = b[field] instanceof Date ? b[field].getTime() : b[field]
            if (av < bv) return -1 * dir
            if (av > bv) return 1 * dir
          }
          return 0
        })
        return chain
      },
      skip(n) {
        skipCount = n
        return chain
      },
      limit(n) {
        limitCount = n
        return chain
      },
      select() {
        return chain
      },
      populate(field) {
        populateFields.push(field)
        return chain
      },
      then(resolve, reject) {
        return execute().then(resolve, reject)
      },
    }
    return chain
  }

  return {
    setSimulateRace11000(val) {
      simulateRace11000 = val
    },
    setSimulateUpdate11000(val) {
      simulateUpdate11000 = val
    },
    setSimulateUpdateConflict(val) {
      simulateUpdateConflict = val
    },
    getStore: () => store,
    find(filter = {}) {
      return makeQuery(store.filter((doc) => matchesEnquiryFilter(doc, filter)))
    },
    async countDocuments(filter = {}) {
      return store.filter((doc) => matchesEnquiryFilter(doc, filter)).length
    },
    async findOne(filter = {}) {
      return store.find((doc) => matchesEnquiryFilter(doc, filter)) || null
    },
    async findById(id) {
      return store.find((doc) => String(doc._id) === String(id)) || null
    },
    async create(doc) {
      if (simulateRace11000) {
        simulateRace11000 = false
        const err = new Error('Duplicate key error')
        err.code = 11000
        throw err
      }
      const duplicate = store.find(
        (item) =>
          String(item.listingId) === String(doc.listingId) &&
          String(item.renterId) === String(doc.renterId) &&
          ACTIVE_ENQUIRY_STATUSES.includes(item.status),
      )
      if (duplicate) {
        const err = new Error('Duplicate key error')
        err.code = 11000
        throw err
      }
      const now = new Date()
      const created = {
        _id: new mongoose.Types.ObjectId(),
        ...doc,
        createdAt: now,
        updatedAt: now,
      }
      store.push(created)
      return created
    },
    findByIdAndUpdate(id, update = {}) {
      const idx = store.findIndex((doc) => String(doc._id) === String(id))
      if (idx === -1) return makeQuery([], true)
      const next = {
        ...store[idx],
        ...(update.$set || {}),
        updatedAt: new Date(),
      }
      store[idx] = next
      return makeQuery([next], true)
    },
    findOneAndUpdate(filter = {}, update = {}) {
      if (simulateUpdate11000) {
        simulateUpdate11000 = false
        const err = new Error('Duplicate key error')
        err.code = 11000
        return {
          populate() {
            return this
          },
          then(_resolve, reject) {
            return Promise.reject(err).catch(reject)
          },
        }
      }
      if (simulateUpdateConflict) {
        simulateUpdateConflict = false
        return makeQuery([], true)
      }
      const idx = store.findIndex((doc) => matchesEnquiryFilter(doc, filter))
      if (idx === -1) return makeQuery([], true)
      const next = {
        ...store[idx],
        ...(update.$set || {}),
        updatedAt: new Date(),
      }
      store[idx] = next
      return makeQuery([next], true)
    },
  }
}

function buildTestHarness() {
  const renterA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-renter-a',
    fullName: 'Renter A',
    city: 'Indore',
    email: 'renterA@example.com',
    phone: '9999900001',
    role: 'renter',
    status: 'active',
  }
  const renterB = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-renter-b',
    fullName: 'Renter B',
    city: 'Bhopal',
    email: 'renterB@example.com',
    role: 'renter',
    status: 'active',
  }
  const ownerA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-owner-a',
    fullName: 'Owner A',
    city: 'Indore',
    email: 'ownerA@example.com',
    phone: '9999900002',
    role: 'owner',
    status: 'active',
  }
  const ownerB = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-owner-b',
    fullName: 'Owner B',
    city: 'Ujjain',
    email: 'ownerB@example.com',
    role: 'owner',
    status: 'active',
  }
  const adminUser = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-admin',
    fullName: 'Admin User',
    email: 'admin@example.com',
    role: 'admin',
    status: 'active',
  }
  const suspendedRenter = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-suspended',
    fullName: 'Suspended Renter',
    email: 'suspended@example.com',
    role: 'renter',
    status: 'suspended',
  }

  const usersByUid = {
    'uid-renter-a': renterA,
    'uid-renter-b': renterB,
    'uid-owner-a': ownerA,
    'uid-owner-b': ownerB,
    'uid-admin': adminUser,
    'uid-suspended': suspendedRenter,
  }
  const usersById = Object.fromEntries(
    Object.values(usersByUid).map((u) => [String(u._id), u]),
  )

  const listingA = {
    _id: new mongoose.Types.ObjectId(),
    ownerId: ownerA._id,
    title: 'Room in Vijay Nagar',
    category: 'room',
    rent: 5500,
    deposit: 5500,
    location: { city: 'Indore', locality: 'Vijay Nagar' },
    images: [],
    availabilityStatus: 'available',
    moderationStatus: 'active',
  }
  const listingB = {
    _id: new mongoose.Types.ObjectId(),
    ownerId: ownerB._id,
    title: 'PG in Freeganj',
    category: 'pg',
    rent: 4500,
    deposit: 4500,
    location: { city: 'Ujjain', locality: 'Freeganj' },
    images: [],
    availabilityStatus: 'available',
    moderationStatus: 'active',
  }
  const hiddenListing = {
    ...listingA,
    _id: new mongoose.Types.ObjectId(),
    title: 'Hidden Listing',
    moderationStatus: 'hidden',
  }

  const listingModel = createInMemoryListingModel(
    [listingA, listingB, hiddenListing],
    usersById,
  )
  const deletedListingId = new mongoose.Types.ObjectId()
  const closedEnquiry = {
    _id: new mongoose.Types.ObjectId(),
    listingId: listingB._id,
    renterId: renterA._id,
    ownerId: ownerB._id,
    message: 'Checking if PG sharing room is still open next month.',
    preferredMoveIn: null,
    status: 'closed',
    ownerResponse: 'Already filled for this month.',
    createdAt: new Date('2026-12-20T00:00:00.000Z'),
    updatedAt: new Date('2026-12-21T00:00:00.000Z'),
  }
  const deletedListingEnquiry = {
    _id: new mongoose.Types.ObjectId(),
    listingId: deletedListingId,
    renterId: renterB._id,
    ownerId: ownerA._id,
    message: 'Is this flat available for a family of three?',
    preferredMoveIn: null,
    status: 'pending',
    ownerResponse: '',
    createdAt: new Date('2026-12-22T00:00:00.000Z'),
    updatedAt: new Date('2026-12-22T00:00:00.000Z'),
  }

  const enquiryModel = createInMemoryEnquiryModel(
    [closedEnquiry, deletedListingEnquiry],
    listingModel,
    usersById,
  )

  const verifyToken = createVerifyFirebaseToken({
    verifyToken: async (token) => {
      const user = usersByUid[token]
      if (!user) {
        const err = new Error('Invalid token')
        err.code = 'auth/argument-error'
        throw err
      }
      return { uid: user.firebaseUid, email: user.email }
    },
  })
  const attachUser = createAttachUser({
    findUserByFirebaseUid: async (uid) => usersByUid[uid] || null,
  })
  const controller = createEnquiryController({
    EnquiryModel: enquiryModel,
    ListingModel: listingModel,
  })

  const app = express()
  app.use(express.json())
  const emitted = []
  const fakeIo = {
    to(room) {
      const targets = [room]
      const chain = {
        to(extra) {
          targets.push(extra)
          return chain
        },
        emit(event, payload) {
          emitted.push({ targets, event, payload })
        },
      }
      return chain
    },
  }
  app.set('io', fakeIo)
  const router = express.Router()
  router.post('/', verifyToken, attachUser, requireRole('renter'), controller.createEnquiry)
  router.get('/sent', verifyToken, attachUser, requireRole('renter'), controller.getSentEnquiries)
  router.get('/received', verifyToken, attachUser, requireRole('owner'), controller.getReceivedEnquiries)
  router.patch('/:id/status', verifyToken, attachUser, requireRole('owner'), controller.updateEnquiryStatus)
  app.use('/api/enquiries', router)
  app.use(errorHandler)

  return {
    app,
    emitted,
    enquiryModel,
    listingModel,
    listingA,
    listingB,
    hiddenListing,
    ownerA,
    ownerB,
    closedEnquiry,
    deletedListingId,
    deletedListingEnquiry,
  }
}

async function withServer(app, run) {
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const baseUrl = `http://127.0.0.1:${server.address().port}`
  try {
    await run(baseUrl)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

describe('Enquiry model & validation', () => {
  it('defines required fields, status enum, and partial unique index for active enquiries', async () => {
    const empty = new Enquiry({})
    await assert.rejects(() => empty.validate())

    const invalidStatus = new Enquiry({
      listingId: new mongoose.Types.ObjectId(),
      renterId: new mongoose.Types.ObjectId(),
      ownerId: new mongoose.Types.ObjectId(),
      message: 'Valid enquiry message for schema check.',
      status: 'replied',
    })
    await assert.rejects(() => invalidStatus.validate())

    const indexes = Enquiry.schema.indexes()
    const partialUnique = indexes.find(
      ([fields, opts]) =>
        fields.listingId === 1 &&
        fields.renterId === 1 &&
        opts?.unique === true &&
        Array.isArray(opts?.partialFilterExpression?.status?.$in),
    )
    assert.ok(partialUnique, 'Expected partial unique index on { listingId, renterId } for active statuses')
  })

  it('validates create/update payloads and rejects privileged field tampering', () => {
    const validId = new mongoose.Types.ObjectId().toString()
    assert.throws(
      () => validateCreateEnquiryBody({ listingId: validId, message: 'short' }),
      /10 characters/i,
    )
    assert.throws(
      () =>
        validateCreateEnquiryBody({
          listingId: validId,
          message: 'Valid enquiry message text.',
          ownerId: validId,
        }),
      /not allowed/i,
    )
    assert.throws(
      () =>
        validateCreateEnquiryBody({
          listingId: validId,
          message: 'Valid enquiry message text.',
          preferredMoveIn: 'not-a-date',
        }),
      /valid date/i,
    )

    const parsed = validateCreateEnquiryBody({
      listingId: validId,
      message: '  Interested in visiting this weekend.  ',
      preferredMoveIn: '2027-01-15',
    })
    assert.equal(parsed.message, 'Interested in visiting this weekend.')
    assert.ok(parsed.preferredMoveIn instanceof Date)

    assert.throws(
      () => validateUpdateEnquiryStatusBody({ status: 'approved' }),
      /pending, responded, or closed/i,
    )
    assert.throws(
      () => validateUpdateEnquiryStatusBody({ status: 'responded', listingId: validId }),
      /cannot be updated/i,
    )
    assert.deepEqual(
      validateUpdateEnquiryStatusBody({
        status: 'responded',
        ownerResponse: '  Available for visit tomorrow at 5 PM.  ',
      }),
      { status: 'responded', ownerResponse: 'Available for visit tomorrow at 5 PM.' },
    )

    assert.throws(() => parseEnquiryListQuery({ status: 'invalid' }), /pending, responded, or closed/i)
    assert.throws(() => parseEnquiryListQuery({ limit: '100' }), /between 1 and 50/i)
  })

  it('omits private email/phone when serializing participants', () => {
    const serialized = serializeEnquiry({
      _id: new mongoose.Types.ObjectId(),
      listingId: null,
      renterId: {
        _id: new mongoose.Types.ObjectId(),
        fullName: 'Safe Renter',
        city: 'Indore',
        email: 'hidden@example.com',
        phone: '9999999999',
      },
      ownerId: {
        _id: new mongoose.Types.ObjectId(),
        fullName: 'Safe Owner',
        city: 'Bhopal',
        email: 'hidden-owner@example.com',
      },
      message: 'Checking room availability and parking space.',
      status: 'pending',
    })
    assert.equal('email' in serialized.renter, false)
    assert.equal('phone' in serialized.renter, false)
    assert.equal('email' in serialized.owner, false)
    assert.equal(serialized.listing, null)
  })
})

describe('Enquiry API authorization, invariants & lifecycle', () => {
  it('enforces renter/owner RBAC and suspended account checks', async () => {
    const { app, listingA, deletedListingEnquiry } = buildTestHarness()
    await withServer(app, async (baseUrl) => {
      assert.equal(
        (await fetch(`${baseUrl}/api/enquiries`, { method: 'POST' })).status,
        401,
      )
      assert.equal(
        (
          await fetch(`${baseUrl}/api/enquiries`, {
            method: 'POST',
            headers: {
              Authorization: 'Bearer uid-owner-a',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              listingId: String(listingA._id),
              message: 'Trying to enquire as owner account.',
            }),
          })
        ).status,
        403,
      )
      assert.equal(
        (
          await fetch(`${baseUrl}/api/enquiries/sent`, {
            headers: { Authorization: 'Bearer uid-suspended' },
          })
        ).status,
        403,
      )
      assert.equal(
        (
          await fetch(`${baseUrl}/api/enquiries/received`, {
            headers: { Authorization: 'Bearer uid-renter-a' },
          })
        ).status,
        403,
      )
      assert.equal(
        (
          await fetch(`${baseUrl}/api/enquiries/${deletedListingEnquiry._id}/status`, {
            method: 'PATCH',
            headers: {
              Authorization: 'Bearer uid-owner-b',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: 'closed' }),
          })
        ).status,
        403,
      )
    })
  })

  it('creates enquiry without altering listing availability and prevents duplicate active enquiries', async () => {
    const { app, enquiryModel, listingModel, listingA, listingB, hiddenListing } =
      buildTestHarness()
    await withServer(app, async (baseUrl) => {
      // Hidden listing rejected
      const hiddenRes = await fetch(`${baseUrl}/api/enquiries`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          listingId: String(hiddenListing._id),
          message: 'Interested in this room near the main square.',
        }),
      })
      assert.equal(hiddenRes.status, 404)

      // Valid creation
      const createRes = await fetch(`${baseUrl}/api/enquiries`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          listingId: String(listingA._id),
          message: 'Hello, can I visit this room tomorrow evening?',
          preferredMoveIn: '2027-01-10',
        }),
      })
      assert.equal(createRes.status, 201)
      const createdBody = await createRes.json()
      assert.equal(createdBody.data.enquiry.status, 'pending')
      // INVARIANT: availabilityStatus must NEVER change automatically!
      assert.equal(listingModel.getById(listingA._id).availabilityStatus, 'available')

      // Duplicate active enquiry blocked (409)
      const dupRes = await fetch(`${baseUrl}/api/enquiries`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          listingId: String(listingA._id),
          message: 'Sending another enquiry while first is pending.',
        }),
      })
      assert.equal(dupRes.status, 409)
      assert.equal((await dupRes.json()).error.code, 'ACTIVE_ENQUIRY_EXISTS')

      // Concurrent 11000 race mapped to 409
      enquiryModel.setSimulateRace11000(true)
      const raceRes = await fetch(`${baseUrl}/api/enquiries`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          listingId: String(listingB._id),
          message: 'Checking if I can submit a new enquiry after close.',
        }),
      })
      assert.equal(raceRes.status, 409)

      // Allowed after previous enquiry on listingB was closed
      const afterClosedRes = await fetch(`${baseUrl}/api/enquiries`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          listingId: String(listingB._id),
          message: 'Checking again if any new bed opened up this month.',
        }),
      })
      assert.equal(afterClosedRes.status, 201)
    })
  })

  it('supports renter sent list, owner received list with counts, status updates, and keeps availability untouched', async () => {
    const { app, listingModel, listingA, deletedListingId, deletedListingEnquiry } =
      buildTestHarness()
    await withServer(app, async (baseUrl) => {
      // Renter A sees own sent enquiries only
      const sentRes = await fetch(`${baseUrl}/api/enquiries/sent`, {
        headers: { Authorization: 'Bearer uid-renter-a' },
      })
      assert.equal(sentRes.status, 200)
      const sentBody = await sentRes.json()
      assert.equal(sentBody.data.pagination.total, 1)
      assert.equal(sentBody.data.items[0].status, 'closed')

      // Renter B sees deleted listing enquiry safely with listingId preserved
      const sentBRes = await fetch(`${baseUrl}/api/enquiries/sent`, {
        headers: { Authorization: 'Bearer uid-renter-b' },
      })
      const sentBBody = await sentBRes.json()
      assert.equal(sentBBody.data.items[0].listingId, String(deletedListingId))
      assert.equal(sentBBody.data.items[0].listing, null)

      // Owner A receives own enquiry + counts
      const receivedRes = await fetch(`${baseUrl}/api/enquiries/received`, {
        headers: { Authorization: 'Bearer uid-owner-a' },
      })
      assert.equal(receivedRes.status, 200)
      const receivedBody = await receivedRes.json()
      assert.equal(receivedBody.data.counts.pending, 1)
      assert.equal(receivedBody.data.counts.total, 1)

      // Owner A updates status to responded then closed
      const respondRes = await fetch(
        `${baseUrl}/api/enquiries/${deletedListingEnquiry._id}/status`,
        {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: 'responded',
            ownerResponse: 'Happy to discuss details.',
          }),
        },
      )
      assert.equal(respondRes.status, 200)
      const respondBody = await respondRes.json()
      assert.equal(respondBody.data.enquiry.status, 'responded')
      assert.equal(respondBody.data.enquiry.ownerResponse, 'Happy to discuss details.')

      const closeRes = await fetch(
        `${baseUrl}/api/enquiries/${deletedListingEnquiry._id}/status`,
        {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: 'closed' }),
        },
      )
      assert.equal(closeRes.status, 200)
      assert.equal((await closeRes.json()).data.enquiry.status, 'closed')
      assert.equal(listingModel.getById(listingA._id).availabilityStatus, 'available')
    })
  })

  it('enforces valid transitions, locks closed enquiries, handles conflicts & 11000 races, and emits socket updates', async () => {
    const {
      app,
      emitted,
      enquiryModel,
      closedEnquiry,
      deletedListingEnquiry,
      ownerA,
    } = buildTestHarness()

    await withServer(app, async (baseUrl) => {
      // Closed enquiry cannot be reopened or edited
      for (const body of [
        { status: 'pending' },
        { status: 'responded' },
        { status: 'closed', ownerResponse: 'Trying to edit closed note.' },
      ]) {
        const res = await fetch(`${baseUrl}/api/enquiries/${closedEnquiry._id}/status`, {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer uid-owner-b',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        })
        assert.equal(res.status, 409)
        assert.equal((await res.json()).error.code, 'ENQUIRY_CLOSED')
      }

      // Transition pending -> responded emits enquiry:statusUpdated
      const toRespondedRes = await fetch(
        `${baseUrl}/api/enquiries/${deletedListingEnquiry._id}/status`,
        {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: 'responded',
            ownerResponse: 'Initial note.',
          }),
        },
      )
      assert.equal(toRespondedRes.status, 200)
      const statusEvents = emitted.filter((evt) => evt.event === 'enquiry:statusUpdated')
      assert.equal(statusEvents.length, 1)
      assert.equal(statusEvents[0].payload.status, 'responded')
      assert.equal(statusEvents[0].payload.previousStatus, 'pending')
      assert.equal(statusEvents[0].payload.source, 'manual')
      assert.ok(statusEvents[0].targets.includes(`enquiry:${deletedListingEnquiry._id}`))
      assert.ok(statusEvents[0].targets.includes(`user:${ownerA._id}`))
      assert.ok(statusEvents[0].targets.includes(`user:${deletedListingEnquiry.renterId}`))

      // Responded -> pending is rejected
      const revertRes = await fetch(
        `${baseUrl}/api/enquiries/${deletedListingEnquiry._id}/status`,
        {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: 'pending' }),
        },
      )
      assert.equal(revertRes.status, 409)
      assert.equal((await revertRes.json()).error.code, 'INVALID_STATUS_TRANSITION')

      // Responded -> responded allowed to update ownerResponse note
      const noteUpdateRes = await fetch(
        `${baseUrl}/api/enquiries/${deletedListingEnquiry._id}/status`,
        {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: 'responded',
            ownerResponse: 'Updated visit timing.',
          }),
        },
      )
      assert.equal(noteUpdateRes.status, 200)
      assert.equal((await noteUpdateRes.json()).data.enquiry.ownerResponse, 'Updated visit timing.')

      // Concurrent update conflict returns 409 STATUS_CONFLICT
      enquiryModel.setSimulateUpdateConflict(true)
      const conflictRes = await fetch(
        `${baseUrl}/api/enquiries/${deletedListingEnquiry._id}/status`,
        {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: 'closed' }),
        },
      )
      assert.equal(conflictRes.status, 409)
      assert.equal((await conflictRes.json()).error.code, 'STATUS_CONFLICT')

      // Duplicate key error (11000) returns 409 ACTIVE_ENQUIRY_EXISTS instead of 500
      enquiryModel.setSimulateUpdate11000(true)
      const dupRes = await fetch(
        `${baseUrl}/api/enquiries/${deletedListingEnquiry._id}/status`,
        {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: 'closed' }),
        },
      )
      assert.equal(dupRes.status, 409)
      assert.equal((await dupRes.json()).error.code, 'ACTIVE_ENQUIRY_EXISTS')

      // Final close succeeds and subsequent edits are blocked
      const closeRes = await fetch(
        `${baseUrl}/api/enquiries/${deletedListingEnquiry._id}/status`,
        {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: 'closed' }),
        },
      )
      assert.equal(closeRes.status, 200)

      const afterCloseRes = await fetch(
        `${baseUrl}/api/enquiries/${deletedListingEnquiry._id}/status`,
        {
          method: 'PATCH',
          headers: {
            Authorization: 'Bearer uid-owner-a',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: 'responded' }),
        },
      )
      assert.equal(afterCloseRes.status, 409)
      assert.equal((await afterCloseRes.json()).error.code, 'ENQUIRY_CLOSED')
    })
  })
})
