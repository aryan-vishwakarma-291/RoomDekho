import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import express from 'express'
import mongoose from 'mongoose'
import { createListingController } from '../src/controllers/listingController.js'
import { createVerifyFirebaseToken } from '../src/middleware/auth.js'
import { createAttachUser, requireRole } from '../src/middleware/authorization.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { Listing, serializeListing } from '../src/models/Listing.js'
import {
  escapeRegex,
  parseListQuery,
  validateAvailabilityBody,
  validateCreateListingBody,
  validateObjectId,
  validateUpdateListingBody,
} from '../src/utils/listingValidation.js'

function matchesFilter(doc, filter = {}) {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or') {
      if (!cond.some((sub) => matchesFilter(doc, sub))) return false
      continue
    }
    const val = key.includes('.')
      ? key.split('.').reduce((acc, part) => acc?.[part], doc)
      : doc[key]

    if (cond instanceof RegExp) {
      if (typeof val !== 'string' || !cond.test(val)) return false
    } else if (
      cond &&
      typeof cond === 'object' &&
      !Array.isArray(cond) &&
      !(cond instanceof mongoose.Types.ObjectId)
    ) {
      if ('$gte' in cond && !(val >= cond.$gte)) return false
      if ('$lte' in cond && !(val <= cond.$lte)) return false
      if ('$all' in cond) {
        if (!Array.isArray(val) || !cond.$all.every((x) => val.includes(x))) {
          return false
        }
      }
    } else if (String(val) !== String(cond)) {
      return false
    }
  }
  return true
}

function createInMemoryListingModel(seedListings = [], usersById = {}) {
  const store = seedListings.map((item) => ({
    ...item,
    _id: item._id || new mongoose.Types.ObjectId(),
    images: item.images ?? [],
    facilities: item.facilities ?? [],
    availabilityStatus: item.availabilityStatus ?? 'available',
    moderationStatus: item.moderationStatus ?? 'active',
    moderationNote: item.moderationNote ?? '',
    createdAt: item.createdAt || new Date('2026-12-24T00:00:00.000Z'),
    updatedAt: item.updatedAt || new Date('2026-12-24T00:00:00.000Z'),
  }))

  const populateDoc = (doc) => {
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

  function makeQuery(items, isSingle = false) {
    let result = [...items]
    let shouldPopulate = false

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
        result = result.slice(n)
        return chain
      },
      limit(n) {
        result = result.slice(0, n)
        return chain
      },
      populate() {
        shouldPopulate = true
        return chain
      },
      then(resolve, reject) {
        const output = isSingle
          ? shouldPopulate
            ? populateDoc(result[0] || null)
            : result[0] || null
          : shouldPopulate
            ? result.map(populateDoc)
            : result
        return Promise.resolve(output).then(resolve, reject)
      },
    }
    return chain
  }

  return {
    store,
    find(filter = {}) {
      return makeQuery(store.filter((doc) => matchesFilter(doc, filter)), false)
    },
    async countDocuments(filter = {}) {
      return store.filter((doc) => matchesFilter(doc, filter)).length
    },
    findOne(filter = {}) {
      return makeQuery(store.filter((doc) => matchesFilter(doc, filter)), true)
    },
    async findById(id) {
      return store.find((doc) => String(doc._id) === String(id)) || null
    },
    async create(doc) {
      const created = {
        _id: new mongoose.Types.ObjectId(),
        createdAt: new Date('2026-12-24T02:00:00.000Z'),
        updatedAt: new Date('2026-12-24T02:00:00.000Z'),
        ...doc,
      }
      store.push(created)
      return created
    },
    async findByIdAndUpdate(id, update) {
      const target = store.find((doc) => String(doc._id) === String(id))
      if (!target) return null
      if (update.$set) {
        for (const [k, v] of Object.entries(update.$set)) {
          if (k.startsWith('location.')) {
            const sub = k.slice('location.'.length)
            target.location = { ...target.location, [sub]: v }
          } else {
            target[k] = v
          }
        }
      }
      if (update.$unset && 'location.coordinates' in update.$unset) {
        const loc = { ...target.location }
        delete loc.coordinates
        target.location = loc
      }
      target.updatedAt = new Date('2026-12-24T03:00:00.000Z')
      return target
    },
    async findByIdAndDelete(id) {
      const idx = store.findIndex((doc) => String(doc._id) === String(id))
      if (idx === -1) return null
      const [removed] = store.splice(idx, 1)
      return removed
    },
  }
}

const VALID_PAYLOAD = {
  title: 'Sunlit Single Room near Metro',
  description: 'Spacious private furnished room with balcony, study desk, and clean attached washroom.',
  category: 'room',
  rent: 11000,
  deposit: 22000,
  location: {
    city: 'Bengaluru',
    locality: 'Koramangala 4th Block',
    address: 'Near Sony World Signal',
  },
  facilities: ['WiFi', 'wifi', 'Power Backup', 'Attached Bath'],
}

function createTestListingApp() {
  const ownerAId = new mongoose.Types.ObjectId()
  const ownerBId = new mongoose.Types.ObjectId()
  const renterId = new mongoose.Types.ObjectId()
  const suspendedOwnerId = new mongoose.Types.ObjectId()

  const users = [
    { _id: ownerAId, firebaseUid: 'uid-owner-a', fullName: 'Owner Alpha', city: 'Bengaluru', role: 'owner', status: 'active' },
    { _id: ownerBId, firebaseUid: 'uid-owner-b', fullName: 'Owner Beta', city: 'Pune', role: 'owner', status: 'active' },
    { _id: renterId, firebaseUid: 'uid-renter', fullName: 'Renter One', city: 'Noida', role: 'renter', status: 'active' },
    { _id: suspendedOwnerId, firebaseUid: 'uid-susp', fullName: 'Suspended Owner', city: 'Delhi', role: 'owner', status: 'suspended' },
  ]
  const usersByUid = Object.fromEntries(users.map((u) => [u.firebaseUid, u]))
  const usersById = Object.fromEntries(users.map((u) => [String(u._id), u]))

  const tokens = {
    'owner-a': { uid: 'uid-owner-a', email: 'a@example.com' },
    'owner-b': { uid: 'uid-owner-b', email: 'b@example.com' },
    renter: { uid: 'uid-renter', email: 'r@example.com' },
    suspended: { uid: 'uid-susp', email: 's@example.com' },
  }

  const activeIdA = new mongoose.Types.ObjectId()
  const pausedIdA = new mongoose.Types.ObjectId()
  const hiddenIdA = new mongoose.Types.ObjectId()
  const activeIdB = new mongoose.Types.ObjectId()
  const removedIdB = new mongoose.Types.ObjectId()

  const seedListings = [
    {
      _id: activeIdA,
      ownerId: ownerAId,
      title: 'Bright Single Room Koramangala',
      description: 'Clean furnished single room ideal for working professionals near tech parks.',
      category: 'room',
      rent: 12000,
      deposit: 24000,
      location: { city: 'Bengaluru', locality: 'Koramangala', address: '4th Block' },
      facilities: ['wifi', 'attached bath'],
      availabilityStatus: 'available',
      moderationStatus: 'active',
      createdAt: new Date('2026-12-20T00:00:00.000Z'),
    },
    {
      _id: pausedIdA,
      ownerId: ownerAId,
      title: 'Quiet PG Stay in HSR Layout',
      description: 'Twin-sharing paying guest stay with meals and reliable high-speed internet.',
      category: 'pg',
      rent: 8500,
      deposit: 12000,
      location: { city: 'Bengaluru', locality: 'HSR Layout', address: 'Sector 2' },
      facilities: ['wifi', 'food'],
      availabilityStatus: 'paused',
      moderationStatus: 'active',
      createdAt: new Date('2026-12-22T00:00:00.000Z'),
    },
    {
      _id: hiddenIdA,
      ownerId: ownerAId,
      title: 'Hidden Moderation Listing Alpha',
      description: 'This listing is hidden by moderation and must not appear in public reads.',
      category: 'flat',
      rent: 18000,
      deposit: 36000,
      location: { city: 'Bengaluru', locality: 'Indiranagar', address: '' },
      facilities: ['wifi'],
      availabilityStatus: 'available',
      moderationStatus: 'hidden',
      moderationNote: 'Pending review',
      createdAt: new Date('2026-12-23T00:00:00.000Z'),
    },
    {
      _id: activeIdB,
      ownerId: ownerBId,
      title: 'Spacious 2BHK Flat in Wakad',
      description: 'Family-friendly flat inside a gated society with parking and power backup.',
      category: 'flat',
      rent: 21000,
      deposit: 42000,
      location: { city: 'Pune', locality: 'Wakad', address: 'Phase 2' },
      facilities: ['parking', 'power backup', 'wifi'],
      availabilityStatus: 'available',
      moderationStatus: 'active',
      createdAt: new Date('2026-12-21T00:00:00.000Z'),
    },
    {
      _id: removedIdB,
      ownerId: ownerBId,
      title: 'Removed Fake Listing Beta',
      description: 'Removed listing that must never be returned on public endpoints.',
      category: 'apartment',
      rent: 5000,
      deposit: 5000,
      location: { city: 'Pune', locality: 'Baner', address: '' },
      facilities: [],
      availabilityStatus: 'available',
      moderationStatus: 'removed',
      createdAt: new Date('2026-12-24T00:00:00.000Z'),
    },
  ]

  const ListingModel = createInMemoryListingModel(seedListings, usersById)
  const verifyFirebaseToken = createVerifyFirebaseToken({
    verifyToken: async (token) => {
      if (!tokens[token]) {
        const err = new Error('invalid')
        err.code = 'auth/invalid-id-token'
        throw err
      }
      return tokens[token]
    },
  })
  const attachUser = createAttachUser({
    findUserByFirebaseUid: async (uid) => usersByUid[uid] || null,
  })
  const authenticate = [verifyFirebaseToken, attachUser]
  const ctrl = createListingController({ ListingModel })

  const app = express()
  app.use(express.json())
  app.get('/api/listings', ctrl.getListings)
  app.get('/api/listings/mine', ...authenticate, requireRole('owner'), ctrl.getMyListings)
  app.post('/api/listings', ...authenticate, requireRole('owner'), ctrl.createListing)
  app.get('/api/listings/:id', ctrl.getListingById)
  app.patch('/api/listings/:id', ...authenticate, requireRole('owner'), ctrl.updateListing)
  app.patch(
    '/api/listings/:id/availability',
    ...authenticate,
    requireRole('owner'),
    ctrl.updateListingAvailability,
  )
  app.delete('/api/listings/:id', ...authenticate, requireRole('owner'), ctrl.deleteListing)
  app.use(errorHandler)

  return {
    app,
    ListingModel,
    ids: {
      ownerAId,
      ownerBId,
      activeIdA: String(activeIdA),
      pausedIdA: String(pausedIdA),
      hiddenIdA: String(hiddenIdA),
      activeIdB: String(activeIdB),
      removedIdB: String(removedIdB),
      missingId: String(new mongoose.Types.ObjectId()),
    },
  }
}

async function sendRequest(app, method, path, { token, body } = {}) {
  const srv = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance))
  })
  const { port } = srv.address()
  try {
    const headers = {}
    if (token) headers.Authorization = `Bearer ${token}`
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
    return { status: response.status, body: await response.json() }
  } finally {
    await new Promise((resolve) => srv.close(resolve))
  }
}

describe('Listing Mongoose model validation', () => {
  it('validates a proper listing and applies defaults', async () => {
    const doc = new Listing({
      ownerId: new mongoose.Types.ObjectId(),
      ...VALID_PAYLOAD,
    })
    await doc.validate()
    assert.equal(doc.availabilityStatus, 'available')
    assert.equal(doc.moderationStatus, 'active')
    assert.deepEqual(doc.images, [])
  })

  it('rejects invalid category, negative rent, bad coordinates, and short text', async () => {
    const doc = new Listing({
      ownerId: new mongoose.Types.ObjectId(),
      title: 'Hi',
      description: 'Too short',
      category: 'villa',
      rent: -100,
      deposit: -5,
      location: {
        city: 'A',
        locality: 'B',
        coordinates: { type: 'Point', coordinates: [999, 200] },
      },
      availabilityStatus: 'booked',
      moderationStatus: 'approved',
    })
    let err = null
    try {
      await doc.validate()
    } catch (error) {
      err = error
    }
    assert.ok(err)
    assert.ok(err.errors.title)
    assert.ok(err.errors.description)
    assert.ok(err.errors.category)
    assert.ok(err.errors.rent)
    assert.ok(err.errors.deposit)
    assert.ok(err.errors.availabilityStatus)
    assert.ok(err.errors.moderationStatus)
    assert.ok(err.errors['location.city'])
    assert.ok(err.errors['location.locality'])
    assert.ok(err.errors['location.coordinates.coordinates'])
  })

  it('serializes listing safely without exposing private owner fields', () => {
    const serialized = serializeListing({
      _id: 'l-1',
      ownerId: {
        _id: 'u-1',
        fullName: 'Owner Name',
        city: 'Pune',
        avatarUrl: '',
        email: 'secret@example.com',
        phone: '+91 9999999999',
      },
      title: 'Test Listing',
      description: 'Description long enough for listing serializer test.',
      category: 'room',
      rent: 9000,
      deposit: 18000,
      location: { city: 'Pune', locality: 'Wakad', address: '' },
      facilities: ['wifi'],
      images: [],
      availabilityStatus: 'available',
      moderationStatus: 'active',
      moderationNote: 'internal note',
    })
    assert.equal(serialized.ownerId, 'u-1')
    assert.equal('email' in serialized.owner, false)
    assert.equal('phone' in serialized.owner, false)
    assert.equal('moderationNote' in serialized, false)
  })
})

describe('listingValidation helpers', () => {
  it('deduplicates facilities and rejects privileged/unknown create fields', () => {
    const parsed = validateCreateListingBody(VALID_PAYLOAD)
    assert.deepEqual(parsed.facilities, ['wifi', 'power backup', 'attached bath'])
    assert.equal(parsed.availabilityStatus, 'available')

    assert.throws(() => validateCreateListingBody({ ...VALID_PAYLOAD, ownerId: 'spoof' }), {
      code: 'FORBIDDEN_FIELD',
    })
    assert.throws(
      () => validateCreateListingBody({ ...VALID_PAYLOAD, moderationStatus: 'active' }),
      { code: 'FORBIDDEN_FIELD' },
    )
    assert.throws(() => validateCreateListingBody({ ...VALID_PAYLOAD, images: [] }), {
      code: 'FORBIDDEN_FIELD',
    })
    assert.throws(() => validateCreateListingBody({ ...VALID_PAYLOAD, extra: true }), {
      code: 'UNKNOWN_FIELD',
    })
  })

  it('supports partial location updates and blocks empty/invalid updates', () => {
    const { setUpdates, unsetUpdates } = validateUpdateListingBody({
      rent: 12500,
      location: { address: 'Updated Street', coordinates: null },
    })
    assert.deepEqual(setUpdates, { rent: 12500, 'location.address': 'Updated Street' })
    assert.deepEqual(unsetUpdates, { 'location.coordinates': '' })

    assert.throws(() => validateUpdateListingBody({}), { code: 'VALIDATION_ERROR' })
    assert.throws(() => validateUpdateListingBody({ moderationStatus: 'removed' }), {
      code: 'FORBIDDEN_FIELD',
    })
    assert.throws(() => validateAvailabilityBody({ availabilityStatus: 'booked' }), {
      code: 'VALIDATION_ERROR',
    })
    assert.throws(() => validateObjectId('not-an-id'), { code: 'INVALID_ID' })
  })

  it('parses list query safely and escapes regex characters', () => {
    assert.equal(escapeRegex('a+b(c)?'), 'a\\+b\\(c\\)\\?')
    const { filter, page, limit } = parseListQuery({
      category: 'flat',
      minRent: '5000',
      maxRent: '20000',
      facilities: 'WiFi, Parking',
      sort: 'price_asc',
      page: '2',
      limit: '10',
    })
    assert.equal(filter.moderationStatus, 'active')
    assert.equal(filter.category, 'flat')
    assert.deepEqual(filter.rent, { $gte: 5000, $lte: 20000 })
    assert.deepEqual(filter.facilities, { $all: ['wifi', 'parking'] })
    assert.equal(page, 2)
    assert.equal(limit, 10)

    assert.throws(() => parseListQuery({ minRent: '20000', maxRent: '5000' }), {
      code: 'VALIDATION_ERROR',
    })
    assert.throws(() => parseListQuery({ limit: '100' }), { code: 'VALIDATION_ERROR' })
    assert.throws(() => parseListQuery({ sort: 'random' }), { code: 'VALIDATION_ERROR' })
  })
})

describe('Listing API endpoints and ownership enforcement', () => {
  it('GET /api/listings is public and returns only active listings with filters & sort', async () => {
    const { app } = createTestListingApp()

    const allRes = await sendRequest(app, 'GET', '/api/listings')
    assert.equal(allRes.status, 200)
    assert.equal(allRes.body.data.pagination.total, 3) // excludes hidden & removed
    assert.equal(allRes.body.data.items.every((i) => i.moderationStatus === 'active'), true)
    assert.equal(allRes.body.data.items[0].owner.fullName, 'Owner Alpha')

    const ascRes = await sendRequest(app, 'GET', '/api/listings?sort=price_asc')
    assert.equal(ascRes.body.data.items[0].rent, 8500)
    assert.equal(ascRes.body.data.items[2].rent, 21000)

    const cityRes = await sendRequest(app, 'GET', '/api/listings?city=Pune&facilities=parking')
    assert.equal(cityRes.status, 200)
    assert.equal(cityRes.body.data.items.length, 1)
    assert.equal(cityRes.body.data.items[0].location.city, 'Pune')
  })

  it('GET /api/listings/:id hides non-active listings and rejects invalid IDs', async () => {
    const { app, ids } = createTestListingApp()

    assert.equal((await sendRequest(app, 'GET', '/api/listings/bad-id')).status, 400)
    assert.equal((await sendRequest(app, 'GET', `/api/listings/${ids.missingId}`)).status, 404)
    assert.equal((await sendRequest(app, 'GET', `/api/listings/${ids.hiddenIdA}`)).status, 404)
    assert.equal((await sendRequest(app, 'GET', `/api/listings/${ids.removedIdB}`)).status, 404)

    const okRes = await sendRequest(app, 'GET', `/api/listings/${ids.activeIdA}`)
    assert.equal(okRes.status, 200)
    assert.equal(okRes.body.data.listing.id, ids.activeIdA)
  })

  it('POST /api/listings enforces auth, owner role, suspension, and assigns ownerId server-side', async () => {
    const { app, ids } = createTestListingApp()

    assert.equal((await sendRequest(app, 'POST', '/api/listings', { body: VALID_PAYLOAD })).status, 401)
    assert.equal(
      (await sendRequest(app, 'POST', '/api/listings', { token: 'renter', body: VALID_PAYLOAD })).status,
      403,
    )
    assert.equal(
      (await sendRequest(app, 'POST', '/api/listings', { token: 'suspended', body: VALID_PAYLOAD })).status,
      403,
    )
    assert.equal(
      (
        await sendRequest(app, 'POST', '/api/listings', {
          token: 'owner-a',
          body: { ...VALID_PAYLOAD, ownerId: String(ids.ownerBId) },
        })
      ).status,
      400,
    )

    const created = await sendRequest(app, 'POST', '/api/listings', {
      token: 'owner-a',
      body: VALID_PAYLOAD,
    })
    assert.equal(created.status, 201)
    assert.equal(created.body.data.listing.ownerId, String(ids.ownerAId))
    assert.equal(created.body.data.listing.moderationStatus, 'active')
    assert.deepEqual(created.body.data.listing.images, [])
  })

  it('GET /api/listings/mine returns only the authenticated owner listings (including paused/hidden)', async () => {
    const { app } = createTestListingApp()

    assert.equal((await sendRequest(app, 'GET', '/api/listings/mine')).status, 401)
    assert.equal((await sendRequest(app, 'GET', '/api/listings/mine', { token: 'renter' })).status, 403)

    const mineA = await sendRequest(app, 'GET', '/api/listings/mine', { token: 'owner-a' })
    assert.equal(mineA.status, 200)
    assert.equal(mineA.body.data.items.length, 3)
  })

  it('PATCH /api/listings/:id & /availability enforce strict listing ownership', async () => {
    const { app, ids } = createTestListingApp()

    const wrongOwner = await sendRequest(app, 'PATCH', `/api/listings/${ids.activeIdA}`, {
      token: 'owner-b',
      body: { rent: 15000 },
    })
    assert.equal(wrongOwner.status, 403)

    const renterAttempt = await sendRequest(app, 'PATCH', `/api/listings/${ids.activeIdA}`, {
      token: 'renter',
      body: { rent: 15000 },
    })
    assert.equal(renterAttempt.status, 403)

    const partialUpdate = await sendRequest(app, 'PATCH', `/api/listings/${ids.activeIdA}`, {
      token: 'owner-a',
      body: { rent: 13500, location: { address: 'New Address Line' } },
    })
    assert.equal(partialUpdate.status, 200)
    assert.equal(partialUpdate.body.data.listing.rent, 13500)
    assert.equal(partialUpdate.body.data.listing.location.city, 'Bengaluru')
    assert.equal(partialUpdate.body.data.listing.location.locality, 'Koramangala')
    assert.equal(partialUpdate.body.data.listing.location.address, 'New Address Line')

    const wrongOwnerAvail = await sendRequest(
      app,
      'PATCH',
      `/api/listings/${ids.activeIdA}/availability`,
      { token: 'owner-b', body: { availabilityStatus: 'occupied' } },
    )
    assert.equal(wrongOwnerAvail.status, 403)

    const ownerAvail = await sendRequest(
      app,
      'PATCH',
      `/api/listings/${ids.activeIdA}/availability`,
      { token: 'owner-a', body: { availabilityStatus: 'occupied' } },
    )
    assert.equal(ownerAvail.status, 200)
    assert.equal(ownerAvail.body.data.listing.availabilityStatus, 'occupied')
  })

  it('DELETE /api/listings/:id enforces strict listing ownership', async () => {
    const { app, ids, ListingModel } = createTestListingApp()

    assert.equal(
      (await sendRequest(app, 'DELETE', `/api/listings/${ids.activeIdA}`)).status,
      401,
    )
    assert.equal(
      (await sendRequest(app, 'DELETE', `/api/listings/${ids.activeIdA}`, { token: 'renter' })).status,
      403,
    )
    assert.equal(
      (await sendRequest(app, 'DELETE', `/api/listings/${ids.activeIdA}`, { token: 'owner-b' })).status,
      403,
    )
    assert.equal(
      (await sendRequest(app, 'DELETE', `/api/listings/${ids.missingId}`, { token: 'owner-a' })).status,
      404,
    )

    const deleted = await sendRequest(app, 'DELETE', `/api/listings/${ids.activeIdA}`, {
      token: 'owner-a',
    })
    assert.equal(deleted.status, 200)
    assert.equal(deleted.body.data.id, ids.activeIdA)
    assert.equal(
      ListingModel.store.some((item) => String(item._id) === ids.activeIdA),
      false,
    )
  })
})
