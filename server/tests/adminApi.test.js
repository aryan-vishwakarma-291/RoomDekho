import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import express from 'express'
import mongoose from 'mongoose'
import { createAdminController, serializeAdminUser } from '../src/controllers/adminController.js'
import { createVerifyFirebaseToken } from '../src/middleware/auth.js'
import { createAttachUser, requireRole } from '../src/middleware/authorization.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import {
  parseAdminListingsQuery,
  parseAdminReportsQuery,
  parseAdminUsersQuery,
  validateModerationBody,
  validateUpdateReportBody,
  validateUpdateUserStatusBody,
} from '../src/utils/adminValidation.js'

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
      !(cond instanceof mongoose.Types.ObjectId) &&
      '$in' in cond
    ) {
      if (!cond.$in.map(String).includes(String(val))) return false
    } else if (String(val) !== String(cond)) {
      return false
    }
  }
  return true
}

function makeQuery(store, filter = {}, { single = false, populateFn = null } = {}) {
  let result = single
    ? store.filter((doc) => matchesFilter(doc, filter))
    : store.filter((doc) => matchesFilter(doc, filter))
  let skipCount = 0
  let limitCount = null
  const popFields = []

  const execute = async () => {
    if (single) {
      const one = result[0] || null
      return one && populateFn ? populateFn(one, popFields) : one
    }
    const end = limitCount === null ? undefined : skipCount + limitCount
    const sliced = result.slice(skipCount, end)
    return populateFn ? sliced.map((d) => populateFn(d, popFields)) : sliced
  }

  const chain = {
    select() {
      return chain
    },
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
    populate(field) {
      popFields.push(field)
      return chain
    },
    then(resolve, reject) {
      return execute().then(resolve, reject)
    },
  }
  return chain
}

function buildTestHarness() {
  const adminA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'secret-uid-admin-a',
    fullName: 'Admin One',
    email: 'admin1@example.com',
    role: 'admin',
    status: 'active',
    city: 'Indore',
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
  }
  const adminB = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'secret-uid-admin-b',
    fullName: 'Admin Two',
    email: 'admin2@example.com',
    role: 'admin',
    status: 'active',
    city: 'Bhopal',
    createdAt: new Date('2026-12-02T00:00:00.000Z'),
  }
  const suspendedAdmin = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'secret-uid-admin-susp',
    fullName: 'Suspended Admin',
    email: 'admin-susp@example.com',
    role: 'admin',
    status: 'suspended',
    createdAt: new Date('2026-12-03T00:00:00.000Z'),
  }
  const renterA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'secret-uid-renter',
    fullName: 'Renter User',
    email: 'renter@example.com',
    role: 'renter',
    status: 'active',
    city: 'Indore',
    createdAt: new Date('2026-12-04T00:00:00.000Z'),
  }
  const ownerA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'secret-uid-owner',
    fullName: 'Owner User',
    email: 'owner@example.com',
    role: 'owner',
    status: 'active',
    city: 'Ujjain',
    createdAt: new Date('2026-12-05T00:00:00.000Z'),
  }

  const users = [adminA, adminB, suspendedAdmin, renterA, ownerA]
  const usersByUid = Object.fromEntries(users.map((u) => [u.firebaseUid, u]))
  const usersById = Object.fromEntries(users.map((u) => [String(u._id), u]))

  const listings = [
    {
      _id: new mongoose.Types.ObjectId(),
      ownerId: ownerA._id,
      title: 'Public Active Room',
      category: 'room',
      rent: 5000,
      deposit: 5000,
      location: { city: 'Indore', locality: 'Vijay Nagar', address: '' },
      facilities: ['wifi'],
      images: [{ url: 'https://res.cloudinary.com/demo/a.jpg', publicId: 'roomdekho/a' }],
      availabilityStatus: 'available',
      moderationStatus: 'active',
      moderationNote: '',
      createdAt: new Date('2026-12-10T00:00:00.000Z'),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      ownerId: ownerA._id,
      title: 'Hidden Suspicious Flat',
      category: 'flat',
      rent: 9000,
      deposit: 18000,
      location: { city: 'Bhopal', locality: 'MP Nagar', address: '' },
      facilities: [],
      images: [],
      availabilityStatus: 'paused',
      moderationStatus: 'hidden',
      moderationNote: 'Pending verification',
      createdAt: new Date('2026-12-11T00:00:00.000Z'),
    },
  ]

  const enquiries = [
    { _id: new mongoose.Types.ObjectId(), status: 'pending' },
    { _id: new mongoose.Types.ObjectId(), status: 'responded' },
  ]

  const reports = [
    {
      _id: new mongoose.Types.ObjectId(),
      reporterId: renterA._id,
      targetType: 'listing',
      targetId: listings[0]._id,
      reason: 'scam_fraud',
      details: 'Asked for advance payment.',
      status: 'open',
      adminNote: '',
      resolvedBy: null,
      createdAt: new Date('2026-12-20T00:00:00.000Z'),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      reporterId: renterA._id,
      targetType: 'user',
      targetId: ownerA._id,
      reason: 'harassment',
      details: 'Rude messages.',
      status: 'open',
      adminNote: '',
      resolvedBy: null,
      createdAt: new Date('2026-12-21T00:00:00.000Z'),
    },
  ]

  const deletedPublicIds = []
  const disconnectedRooms = []

  const UserModel = {
    find: (f) => makeQuery(users, f),
    findById: (id) => makeQuery(users, { _id: id }, { single: true }),
    async countDocuments(f) {
      return users.filter((u) => matchesFilter(u, f)).length
    },
    async findByIdAndUpdate(id, update) {
      const idx = users.findIndex((u) => String(u._id) === String(id))
      if (idx === -1) return null
      users[idx] = { ...users[idx], ...(update.$set || {}), updatedAt: new Date() }
      return users[idx]
    },
  }

  const populateListing = (doc, fields) => {
    const copy = { ...doc }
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
    return copy
  }

  const ListingModel = {
    getStore: () => listings,
    find: (f) => makeQuery(listings, f, { populateFn: populateListing }),
    findById: (id) =>
      makeQuery(listings, { _id: id }, { single: true, populateFn: populateListing }),
    async countDocuments(f) {
      return listings.filter((l) => matchesFilter(l, f)).length
    },
    findByIdAndUpdate(id, update) {
      const idx = listings.findIndex((l) => String(l._id) === String(id))
      if (idx === -1) return makeQuery([], {}, { single: true })
      listings[idx] = { ...listings[idx], ...(update.$set || {}), updatedAt: new Date() }
      return makeQuery([listings[idx]], {}, { single: true, populateFn: populateListing })
    },
    async findByIdAndDelete(id) {
      const idx = listings.findIndex((l) => String(l._id) === String(id))
      if (idx === -1) return null
      const [removed] = listings.splice(idx, 1)
      return removed
    },
  }

  const EnquiryModel = {
    async countDocuments(f) {
      return enquiries.filter((e) => matchesFilter(e, f)).length
    },
  }

  const populateReport = (doc, fields) => {
    const copy = { ...doc }
    if (fields.includes('reporterId')) {
      const u = usersById[String(doc.reporterId)]
      if (u) copy.reporterId = { _id: u._id, fullName: u.fullName, role: u.role }
    }
    if (fields.includes('resolvedBy') && doc.resolvedBy) {
      const u = usersById[String(doc.resolvedBy)]
      if (u) copy.resolvedBy = { _id: u._id, fullName: u.fullName }
    }
    return copy
  }

  const ReportModel = {
    find: (f) => makeQuery(reports, f, { populateFn: populateReport }),
    findById: (id) => makeQuery(reports, { _id: id }, { single: true }),
    async countDocuments(f) {
      return reports.filter((r) => matchesFilter(r, f)).length
    },
    findByIdAndUpdate(id, update) {
      const idx = reports.findIndex((r) => String(r._id) === String(id))
      if (idx === -1) return makeQuery([], {}, { single: true })
      reports[idx] = { ...reports[idx], ...(update.$set || {}), updatedAt: new Date() }
      return makeQuery([reports[idx]], {}, { single: true, populateFn: populateReport })
    },
  }

  const mediaService = {
    async deleteImages(publicIds) {
      deletedPublicIds.push(...publicIds)
      return { deleted: publicIds.length, failed: 0 }
    },
  }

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
  const controller = createAdminController({
    UserModel,
    ListingModel,
    EnquiryModel,
    ReportModel,
    mediaService,
  })

  const app = express()
  app.use(express.json())
  app.set('io', {
    in(room) {
      return {
        disconnectSockets() {
          disconnectedRooms.push(room)
        },
      }
    },
  })

  const router = express.Router()
  router.use(verifyToken, attachUser, requireRole('admin'))
  router.get('/stats', controller.getStats)
  router.get('/users', controller.getUsers)
  router.patch('/users/:id/status', controller.updateUserStatus)
  router.get('/listings', controller.getListings)
  router.patch('/listings/:id/moderation', controller.updateListingModeration)
  router.delete('/listings/:id', controller.deleteListingPermanently)
  router.get('/reports', controller.getReports)
  router.patch('/reports/:id', controller.updateReport)
  app.use('/api/admin', router)
  app.use(errorHandler)

  return {
    app,
    adminA,
    adminB,
    renterA,
    ownerA,
    listings,
    reports,
    deletedPublicIds,
    disconnectedRooms,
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

describe('Admin validation & safe user serializer', () => {
  it('omits firebaseUid and validates admin query/body inputs', () => {
    const safe = serializeAdminUser({
      _id: new mongoose.Types.ObjectId(),
      firebaseUid: 'secret-firebase-uid',
      fullName: 'Alice',
      email: 'alice@example.com',
      role: 'renter',
      status: 'active',
    })
    assert.equal('firebaseUid' in safe, false)

    assert.throws(() => parseAdminUsersQuery({ role: 'superadmin' }), /renter, owner, or admin/i)
    assert.throws(() => validateUpdateUserStatusBody({ status: 'banned' }), /active or suspended/i)
    assert.throws(() => validateUpdateUserStatusBody({ status: 'suspended', role: 'renter' }), /cannot be updated/i)
    assert.throws(() => parseAdminListingsQuery({ moderationStatus: 'draft' }), /active, hidden, or removed/i)
    assert.throws(() => validateModerationBody({ moderationStatus: 'hidden', title: 'Hack' }), /cannot be updated/i)
    assert.throws(() => parseAdminReportsQuery({ targetType: 'chat' }), /listing or user/i)
    assert.throws(() => validateUpdateReportBody({ status: 'open' }), /reviewed, resolved, or dismissed/i)
  })
})

describe('Admin API authorization & workflows', () => {
  it('blocks unauthenticated, renter, owner, and suspended-admin access on every admin endpoint', async () => {
    const { app, renterA, listings, reports } = buildTestHarness()
    await withServer(app, async (baseUrl) => {
      const endpoints = [
        ['GET', '/api/admin/stats'],
        ['GET', '/api/admin/users'],
        ['PATCH', `/api/admin/users/${renterA._id}/status`],
        ['GET', '/api/admin/listings'],
        ['PATCH', `/api/admin/listings/${listings[0]._id}/moderation`],
        ['DELETE', `/api/admin/listings/${listings[0]._id}`],
        ['GET', '/api/admin/reports'],
        ['PATCH', `/api/admin/reports/${reports[0]._id}`],
      ]

      for (const [method, path] of endpoints) {
        assert.equal((await fetch(`${baseUrl}${path}`, { method })).status, 401)
        for (const token of [
          'secret-uid-renter',
          'secret-uid-owner',
          'secret-uid-admin-susp',
        ]) {
          const res = await fetch(`${baseUrl}${path}`, {
            method,
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: method === 'PATCH' ? JSON.stringify({}) : undefined,
          })
          assert.equal(res.status, 403, `${token} should be 403 on ${method} ${path}`)
        }
      }
    })
  })

  it('returns accurate stats and hides firebaseUid in user list & status updates', async () => {
    const { app, adminA, adminB, renterA, disconnectedRooms } = buildTestHarness()
    await withServer(app, async (baseUrl) => {
      const statsRes = await fetch(`${baseUrl}/api/admin/stats`, {
        headers: { Authorization: 'Bearer secret-uid-admin-a' },
      })
      assert.equal(statsRes.status, 200)
      const stats = (await statsRes.json()).data
      assert.equal(stats.users.total, 5)
      assert.equal(stats.listings.active, 1)
      assert.equal(stats.listings.hidden, 1)
      assert.equal(stats.enquiries.total, 2)
      assert.equal(stats.reports.open, 2)

      const usersRes = await fetch(`${baseUrl}/api/admin/users?role=renter&q=Renter`, {
        headers: { Authorization: 'Bearer secret-uid-admin-a' },
      })
      assert.equal(usersRes.status, 200)
      const usersBody = await usersRes.json()
      assert.equal(usersBody.data.items.length, 1)
      assert.equal('firebaseUid' in usersBody.data.items[0], false)

      // Self-suspension blocked (400)
      const selfRes = await fetch(`${baseUrl}/api/admin/users/${adminA._id}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer secret-uid-admin-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'suspended' }),
      })
      assert.equal(selfRes.status, 400)
      assert.equal((await selfRes.json()).error.code, 'CANNOT_SUSPEND_SELF')

      // Suspending another admin blocked (403)
      const otherAdminRes = await fetch(`${baseUrl}/api/admin/users/${adminB._id}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer secret-uid-admin-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'suspended' }),
      })
      assert.equal(otherAdminRes.status, 403)

      // Suspend renter -> disconnects live sockets; then reactivate
      const suspendRes = await fetch(`${baseUrl}/api/admin/users/${renterA._id}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer secret-uid-admin-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'suspended' }),
      })
      assert.equal(suspendRes.status, 200)
      assert.equal((await suspendRes.json()).data.user.status, 'suspended')
      assert.deepEqual(disconnectedRooms, [`user:${renterA._id}`])

      const reactivateRes = await fetch(`${baseUrl}/api/admin/users/${renterA._id}/status`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer secret-uid-admin-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'active' }),
      })
      assert.equal(reactivateRes.status, 200)
      assert.equal((await reactivateRes.json()).data.user.status, 'active')
    })
  })

  it('moderates listings, deletes permanently with Cloudinary cleanup, and resolves/dismisses reports', async () => {
    const { app, adminA, listings, reports, deletedPublicIds } = buildTestHarness()
    await withServer(app, async (baseUrl) => {
      // List all including hidden
      const allRes = await fetch(`${baseUrl}/api/admin/listings`, {
        headers: { Authorization: 'Bearer secret-uid-admin-a' },
      })
      assert.equal((await allRes.json()).data.pagination.total, 2)

      // Moderate active -> hidden
      const modRes = await fetch(`${baseUrl}/api/admin/listings/${listings[0]._id}/moderation`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer secret-uid-admin-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          moderationStatus: 'hidden',
          moderationNote: 'Temporarily hidden under review',
        }),
      })
      assert.equal(modRes.status, 200)
      const modBody = await modRes.json()
      assert.equal(modBody.data.listing.moderationStatus, 'hidden')
      assert.equal(modBody.data.listing.moderationNote, 'Temporarily hidden under review')

      // Public query excludes hidden listings
      const publicVisible = listings.filter((l) => l.moderationStatus === 'active')
      assert.equal(publicVisible.length, 0)

      // Permanently delete listing + verify Cloudinary cleanup
      const delRes = await fetch(`${baseUrl}/api/admin/listings/${listings[0]._id}`, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer secret-uid-admin-a' },
      })
      assert.equal(delRes.status, 200)
      assert.deepEqual(deletedPublicIds, ['roomdekho/a'])

      // Reports list with hydrated target summaries (no firebaseUid/email)
      const repRes = await fetch(`${baseUrl}/api/admin/reports?status=open`, {
        headers: { Authorization: 'Bearer secret-uid-admin-a' },
      })
      const repBody = await repRes.json()
      assert.equal(repBody.data.items.length, 2)
      const userReport = repBody.data.items.find((r) => r.targetType === 'user')
      assert.equal('firebaseUid' in userReport.target, false)
      assert.equal('email' in userReport.target, false)

      // Resolve & dismiss reports
      const resolveRes = await fetch(`${baseUrl}/api/admin/reports/${reports[0]._id}`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer secret-uid-admin-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'resolved',
          adminNote: 'Listing removed permanently.',
        }),
      })
      assert.equal(resolveRes.status, 200)
      const resolvedBody = await resolveRes.json()
      assert.equal(resolvedBody.data.report.status, 'resolved')
      assert.equal(resolvedBody.data.report.resolvedBy.id, String(adminA._id))

      const dismissRes = await fetch(`${baseUrl}/api/admin/reports/${reports[1]._id}`, {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer secret-uid-admin-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'dismissed',
          adminNote: 'No policy violation found.',
        }),
      })
      assert.equal(dismissRes.status, 200)
      assert.equal((await dismissRes.json()).data.report.status, 'dismissed')
    })
  })
})
