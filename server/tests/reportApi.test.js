import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import express from 'express'
import mongoose from 'mongoose'
import { createReportController } from '../src/controllers/reportController.js'
import { createVerifyFirebaseToken } from '../src/middleware/auth.js'
import { createAttachUser } from '../src/middleware/authorization.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { Report } from '../src/models/Report.js'
import { validateCreateReportBody } from '../src/utils/reportValidation.js'

function buildTestHarness() {
  const renterA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-renter-a',
    fullName: 'Renter A',
    email: 'renterA@example.com',
    role: 'renter',
    status: 'active',
  }
  const ownerA = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-owner-a',
    fullName: 'Owner A',
    email: 'ownerA@example.com',
    role: 'owner',
    status: 'active',
  }
  const suspendedUser = {
    _id: new mongoose.Types.ObjectId(),
    firebaseUid: 'uid-suspended',
    fullName: 'Suspended User',
    email: 'suspended@example.com',
    role: 'renter',
    status: 'suspended',
  }
  const usersByUid = {
    'uid-renter-a': renterA,
    'uid-owner-a': ownerA,
    'uid-suspended': suspendedUser,
  }
  const usersById = Object.fromEntries(
    Object.values(usersByUid).map((u) => [String(u._id), u]),
  )

  const activeListing = {
    _id: new mongoose.Types.ObjectId(),
    ownerId: ownerA._id,
    title: 'Active Room',
    moderationStatus: 'active',
  }
  const hiddenListing = {
    _id: new mongoose.Types.ObjectId(),
    ownerId: ownerA._id,
    title: 'Hidden Room',
    moderationStatus: 'hidden',
  }
  const listings = [activeListing, hiddenListing]

  const reports = []
  let simulateRace11000 = false

  const ReportModel = {
    getStore: () => reports,
    setSimulateRace11000: (val) => {
      simulateRace11000 = val
    },
    async findOne(filter = {}) {
      return (
        reports.find(
          (r) =>
            String(r.reporterId) === String(filter.reporterId) &&
            r.targetType === filter.targetType &&
            String(r.targetId) === String(filter.targetId) &&
            r.status === filter.status,
        ) || null
      )
    },
    async create(doc) {
      if (simulateRace11000) {
        simulateRace11000 = false
        const err = new Error('Duplicate key error')
        err.code = 11000
        throw err
      }
      const created = {
        _id: new mongoose.Types.ObjectId(),
        ...doc,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      reports.push(created)
      return created
    },
  }

  const ListingModel = {
    async findOne(filter = {}) {
      return (
        listings.find(
          (l) =>
            String(l._id) === String(filter._id) &&
            (!filter.moderationStatus || l.moderationStatus === filter.moderationStatus),
        ) || null
      )
    },
  }

  const UserModel = {
    async findById(id) {
      return usersById[String(id)] || null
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
  const controller = createReportController({
    ReportModel,
    ListingModel,
    UserModel,
  })

  const app = express()
  app.use(express.json())
  app.post('/api/reports', verifyToken, attachUser, controller.createReport)
  app.use(errorHandler)

  return { app, ReportModel, renterA, ownerA, activeListing, hiddenListing }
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

describe('Report model & validation', () => {
  it('defines required fields, enums, and partial unique open-report index', async () => {
    const empty = new Report({})
    await assert.rejects(() => empty.validate())

    const indexes = Report.schema.indexes()
    const uniqueOpen = indexes.find(
      ([fields, opts]) =>
        fields.reporterId === 1 &&
        fields.targetType === 1 &&
        fields.targetId === 1 &&
        opts?.unique === true &&
        opts?.partialFilterExpression?.status === 'open',
    )
    assert.ok(uniqueOpen, 'Expected unique partial index for open reports')
  })

  it('rejects invalid reasons, target types, IDs, tampered fields, and short "other" details', () => {
    const validId = new mongoose.Types.ObjectId().toString()
    assert.throws(
      () => validateCreateReportBody({ targetType: 'room', targetId: validId, reason: 'fake_listing' }),
      /listing or user/i,
    )
    assert.throws(
      () => validateCreateReportBody({ targetType: 'listing', targetId: 'bad-id', reason: 'fake_listing' }),
      /Invalid Listing ID/i,
    )
    assert.throws(
      () => validateCreateReportBody({ targetType: 'listing', targetId: validId, reason: 'spam' }),
      /valid report reason/i,
    )
    assert.throws(
      () =>
        validateCreateReportBody({
          targetType: 'listing',
          targetId: validId,
          reason: 'other',
          details: 'too short',
        }),
      /10 characters/i,
    )
    assert.throws(
      () =>
        validateCreateReportBody({
          targetType: 'listing',
          targetId: validId,
          reason: 'fake_listing',
          status: 'resolved',
        }),
      /not allowed/i,
    )
  })
})

describe('POST /api/reports API', () => {
  it('rejects unauthenticated and suspended users', async () => {
    const { app, activeListing } = buildTestHarness()
    await withServer(app, async (baseUrl) => {
      assert.equal(
        (await fetch(`${baseUrl}/api/reports`, { method: 'POST' })).status,
        401,
      )
      assert.equal(
        (
          await fetch(`${baseUrl}/api/reports`, {
            method: 'POST',
            headers: {
              Authorization: 'Bearer uid-suspended',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              targetType: 'listing',
              targetId: String(activeListing._id),
              reason: 'fake_listing',
            }),
          })
        ).status,
        403,
      )
    })
  })

  it('validates target existence, prevents self-reporting, and prevents duplicate open reports', async () => {
    const { app, ReportModel, renterA, ownerA, activeListing, hiddenListing } =
      buildTestHarness()
    await withServer(app, async (baseUrl) => {
      const missingId = new mongoose.Types.ObjectId().toString()

      // Nonexistent listing
      const missingListing = await fetch(`${baseUrl}/api/reports`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetType: 'listing',
          targetId: missingId,
          reason: 'fake_listing',
        }),
      })
      assert.equal(missingListing.status, 404)

      // Hidden listing treated as unavailable (404)
      const hiddenRes = await fetch(`${baseUrl}/api/reports`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetType: 'listing',
          targetId: String(hiddenListing._id),
          reason: 'wrong_info',
        }),
      })
      assert.equal(hiddenRes.status, 404)

      // Nonexistent user
      const missingUser = await fetch(`${baseUrl}/api/reports`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetType: 'user',
          targetId: missingId,
          reason: 'harassment',
        }),
      })
      assert.equal(missingUser.status, 404)

      // Self-report listing blocked
      const selfListing = await fetch(`${baseUrl}/api/reports`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-owner-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetType: 'listing',
          targetId: String(activeListing._id),
          reason: 'wrong_info',
        }),
      })
      assert.equal(selfListing.status, 400)
      assert.equal((await selfListing.json()).error.code, 'CANNOT_REPORT_SELF')

      // Self-report user blocked
      const selfUser = await fetch(`${baseUrl}/api/reports`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetType: 'user',
          targetId: String(renterA._id),
          reason: 'other',
          details: 'Attempting to report my own user account.',
        }),
      })
      assert.equal(selfUser.status, 400)

      // Valid listing report
      const okListing = await fetch(`${baseUrl}/api/reports`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetType: 'listing',
          targetId: String(activeListing._id),
          reason: 'scam_fraud',
          details: 'Asked for advance transfer before any visit.',
        }),
      })
      assert.equal(okListing.status, 201)
      const okBody = await okListing.json()
      assert.equal(okBody.data.report.status, 'open')
      assert.equal(okBody.data.report.reporterId, String(renterA._id))

      // Duplicate open report blocked (409)
      const dupRes = await fetch(`${baseUrl}/api/reports`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetType: 'listing',
          targetId: String(activeListing._id),
          reason: 'fake_listing',
        }),
      })
      assert.equal(dupRes.status, 409)
      assert.equal((await dupRes.json()).error.code, 'DUPLICATE_REPORT')

      // Concurrent 11000 race on user report mapped to 409
      ReportModel.setSimulateRace11000(true)
      const raceRes = await fetch(`${baseUrl}/api/reports`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetType: 'user',
          targetId: String(ownerA._id),
          reason: 'harassment',
        }),
      })
      assert.equal(raceRes.status, 409)

      // Valid user report
      const okUser = await fetch(`${baseUrl}/api/reports`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer uid-renter-a',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetType: 'user',
          targetId: String(ownerA._id),
          reason: 'harassment',
        }),
      })
      assert.equal(okUser.status, 201)
    })
  })
})
