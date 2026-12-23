import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import express from 'express'
import { createUserController } from '../src/controllers/userController.js'
import { createVerifyFirebaseToken } from '../src/middleware/auth.js'
import { createAttachUser, requireRole } from '../src/middleware/authorization.js'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { serializeUser, User } from '../src/models/User.js'
import { validateSyncBody, validateUpdateProfileBody } from '../src/utils/userValidation.js'

function createInMemoryUserModel(seedUsers = []) {
  let nextId = 1
  const store = seedUsers.map((user) => ({
    _id: user._id || `id-${nextId++}`,
    createdAt: user.createdAt || new Date('2026-12-23T00:00:00.000Z'),
    updatedAt: user.updatedAt || new Date('2026-12-23T00:00:00.000Z'),
    phone: '',
    city: '',
    avatarUrl: '',
    status: 'active',
    ...user,
  }))

  return {
    store,
    async findOne(query) {
      return store.find((user) => user.firebaseUid === query.firebaseUid) || null
    },
    async create(doc) {
      const created = {
        _id: `id-${nextId++}`,
        createdAt: new Date('2026-12-23T00:00:00.000Z'),
        updatedAt: new Date('2026-12-23T00:00:00.000Z'),
        ...doc,
      }
      store.push(created)
      return created
    },
    async findByIdAndUpdate(id, update) {
      const target = store.find((user) => user._id === id)
      if (!target) return null
      Object.assign(target, update.$set, { updatedAt: new Date('2026-12-23T01:00:00.000Z') })
      return target
    },
  }
}

function createTestUserApp({ tokenUsers = {}, seedUsers = [] } = {}) {
  const UserModel = createInMemoryUserModel(seedUsers)
  const verifyFirebaseToken = createVerifyFirebaseToken({
    verifyToken: async (token) => {
      const decoded = tokenUsers[token]
      if (!decoded) {
        const err = new Error('Invalid token')
        err.code = 'auth/invalid-id-token'
        throw err
      }
      return decoded
    },
  })
  const attachUser = createAttachUser({
    findUserByFirebaseUid: (uid) => UserModel.findOne({ firebaseUid: uid }),
  })
  const { syncUser, getMe, updateMe } = createUserController({ UserModel })

  const app = express()
  app.use(express.json())
  app.post('/api/users/sync', verifyFirebaseToken, syncUser)
  app.get('/api/users/me', verifyFirebaseToken, attachUser, getMe)
  app.patch('/api/users/me', verifyFirebaseToken, attachUser, updateMe)
  app.get('/api/owner-only', verifyFirebaseToken, attachUser, requireRole('owner', 'admin'), (_req, res) => {
    res.status(200).json({ success: true, data: { allowed: true } })
  })
  app.use(errorHandler)

  return { app, UserModel }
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

describe('User Mongoose model validation', () => {
  it('applies defaults and normalizes email for valid user', async () => {
    const doc = new User({
      firebaseUid: 'fb-uid-1',
      email: '  Renter@Example.COM ',
      fullName: '  Asha Rao  ',
    })
    await doc.validate()
    assert.equal(doc.role, 'renter')
    assert.equal(doc.status, 'active')
    assert.equal(doc.email, 'renter@example.com')
    assert.equal(doc.fullName, 'Asha Rao')
  })

  it('rejects invalid role, status, short fullName, invalid phone, and invalid avatarUrl', async () => {
    const doc = new User({
      firebaseUid: 'fb-uid-2',
      email: 'test@example.com',
      fullName: 'A',
      role: 'superadmin',
      status: 'banned',
      phone: 'abc',
      avatarUrl: 'javascript:alert(1)',
    })
    let err = null
    try {
      await doc.validate()
    } catch (error) {
      err = error
    }
    assert.ok(err)
    assert.ok(err.errors.fullName)
    assert.ok(err.errors.role)
    assert.ok(err.errors.status)
    assert.ok(err.errors.phone)
    assert.ok(err.errors.avatarUrl)
  })

  it('serializes only public-safe profile fields', () => {
    const serialized = serializeUser({
      _id: 'mongo-1',
      firebaseUid: 'fb-1',
      email: 'a@b.com',
      fullName: 'Asha',
      role: 'owner',
      status: 'active',
      __v: 0,
      internalSecret: 'nope',
    })
    assert.equal(serialized.id, 'mongo-1')
    assert.equal('__v' in serialized, false)
    assert.equal('internalSecret' in serialized, false)
  })
})

describe('userValidation helpers', () => {
  it('validateSyncBody accepts renter/owner and rejects admin or status tampering', () => {
    assert.deepEqual(validateSyncBody({ fullName: 'Asha Rao', role: 'owner' }), {
      fullName: 'Asha Rao',
      role: 'owner',
    })
    assert.throws(() => validateSyncBody({ role: 'admin' }), { code: 'INVALID_ROLE' })
    assert.throws(() => validateSyncBody({ status: 'active' }), { code: 'FORBIDDEN_FIELD' })
    assert.throws(() => validateSyncBody({ firebaseUid: 'spoof' }), { code: 'FORBIDDEN_FIELD' })
  })

  it('validateUpdateProfileBody blocks privileged/unknown fields and empty updates', () => {
    assert.throws(() => validateUpdateProfileBody({ role: 'admin' }), { code: 'FORBIDDEN_FIELD' })
    assert.throws(() => validateUpdateProfileBody({ status: 'suspended' }), { code: 'FORBIDDEN_FIELD' })
    assert.throws(() => validateUpdateProfileBody({ email: 'new@example.com' }), { code: 'FORBIDDEN_FIELD' })
    assert.throws(() => validateUpdateProfileBody({ extraField: 'x' }), { code: 'UNKNOWN_FIELD' })
    assert.throws(() => validateUpdateProfileBody({}), { code: 'VALIDATION_ERROR' })
    assert.throws(() => validateUpdateProfileBody({ fullName: { $ne: '' } }), { code: 'VALIDATION_ERROR' })
    assert.deepEqual(
      validateUpdateProfileBody({ fullName: '  Rohan Kumar ', city: 'Pune', phone: '+91 9876543210' }),
      { fullName: 'Rohan Kumar', city: 'Pune', phone: '+91 9876543210' },
    )
  })
})

describe('User APIs, role middleware, and suspended-account checks', () => {
  const tokenUsers = {
    'new-renter-token': { uid: 'uid-new-1', email: 'new1@example.com', email_verified: true, name: 'New Renter' },
    'new-owner-token': { uid: 'uid-new-2', email: 'new2@example.com', email_verified: true, name: 'New Owner' },
    'renter-token': { uid: 'uid-renter', email: 'renter@example.com', email_verified: true },
    'owner-token': { uid: 'uid-owner', email: 'owner@example.com', email_verified: true },
    'suspended-token': { uid: 'uid-suspended', email: 'suspended@example.com', email_verified: true },
  }

  const baseSeed = [
    { _id: 'u-renter', firebaseUid: 'uid-renter', email: 'renter@example.com', fullName: 'Renter One', role: 'renter', status: 'active' },
    { _id: 'u-owner', firebaseUid: 'uid-owner', email: 'owner@example.com', fullName: 'Owner One', role: 'owner', status: 'active' },
    { _id: 'u-susp', firebaseUid: 'uid-suspended', email: 'suspended@example.com', fullName: 'Suspended User', role: 'owner', status: 'suspended' },
  ]

  it('rejects unauthenticated requests with 401', async () => {
    const { app } = createTestUserApp({ tokenUsers, seedUsers: baseSeed })
    assert.equal((await sendRequest(app, 'GET', '/api/users/me')).status, 401)
    assert.equal((await sendRequest(app, 'PATCH', '/api/users/me', { body: { city: 'Pune' } })).status, 401)
    assert.equal((await sendRequest(app, 'POST', '/api/users/sync', { body: {} })).status, 401)
  })

  it('creates renter/owner on sync and blocks admin self-assignment', async () => {
    const { app } = createTestUserApp({ tokenUsers, seedUsers: baseSeed })

    const adminAttempt = await sendRequest(app, 'POST', '/api/users/sync', {
      token: 'new-renter-token',
      body: { role: 'admin' },
    })
    assert.equal(adminAttempt.status, 400)
    assert.equal(adminAttempt.body.error.code, 'INVALID_ROLE')

    const createdRenter = await sendRequest(app, 'POST', '/api/users/sync', {
      token: 'new-renter-token',
      body: { fullName: 'Asha Renter', role: 'renter', city: 'Bengaluru' },
    })
    assert.equal(createdRenter.status, 201)
    assert.equal(createdRenter.body.data.user.role, 'renter')
    assert.equal(createdRenter.body.data.user.status, 'active')

    const createdOwner = await sendRequest(app, 'POST', '/api/users/sync', {
      token: 'new-owner-token',
      body: { fullName: 'Vikram Owner', role: 'owner' },
    })
    assert.equal(createdOwner.status, 201)
    assert.equal(createdOwner.body.data.user.role, 'owner')

    // Repeat sync must NOT overwrite existing role
    const repeatSync = await sendRequest(app, 'POST', '/api/users/sync', {
      token: 'new-renter-token',
      body: { role: 'owner' },
    })
    assert.equal(repeatSync.status, 200)
    assert.equal(repeatSync.body.data.user.role, 'renter')
  })

  it('GET /api/users/me returns 404 when profile missing, 403 when suspended, and 200 when active', async () => {
    const { app } = createTestUserApp({ tokenUsers, seedUsers: baseSeed })

    const missing = await sendRequest(app, 'GET', '/api/users/me', { token: 'new-renter-token' })
    assert.equal(missing.status, 404)
    assert.equal(missing.body.error.code, 'USER_NOT_FOUND')

    const suspended = await sendRequest(app, 'GET', '/api/users/me', { token: 'suspended-token' })
    assert.equal(suspended.status, 403)
    assert.equal(suspended.body.error.code, 'ACCOUNT_SUSPENDED')

    const active = await sendRequest(app, 'GET', '/api/users/me', { token: 'renter-token' })
    assert.equal(active.status, 200)
    assert.equal(active.body.data.user.email, 'renter@example.com')
    assert.equal(active.body.data.user.role, 'renter')
  })

  it('PATCH /api/users/me updates whitelisted fields and blocks role/status changes', async () => {
    const { app, UserModel } = createTestUserApp({ tokenUsers, seedUsers: baseSeed })

    const roleAttempt = await sendRequest(app, 'PATCH', '/api/users/me', {
      token: 'renter-token',
      body: { fullName: 'Changed Name', role: 'admin' },
    })
    assert.equal(roleAttempt.status, 400)
    assert.equal(roleAttempt.body.error.code, 'FORBIDDEN_FIELD')
    assert.equal(UserModel.store.find((u) => u._id === 'u-renter').fullName, 'Renter One')

    const statusAttempt = await sendRequest(app, 'PATCH', '/api/users/me', {
      token: 'renter-token',
      body: { status: 'suspended' },
    })
    assert.equal(statusAttempt.status, 400)
    assert.equal(statusAttempt.body.error.code, 'FORBIDDEN_FIELD')

    const updated = await sendRequest(app, 'PATCH', '/api/users/me', {
      token: 'renter-token',
      body: {
        fullName: 'Renter Updated',
        phone: '+91 9876543210',
        city: 'Noida',
        avatarUrl: 'https://example.com/pic.jpg',
      },
    })
    assert.equal(updated.status, 200)
    assert.equal(updated.body.data.user.fullName, 'Renter Updated')
    assert.equal(updated.body.data.user.city, 'Noida')
    assert.equal(updated.body.data.user.phone, '+91 9876543210')
    assert.equal(updated.body.data.user.role, 'renter')
    assert.equal(updated.body.data.user.status, 'active')
  })

  it('requireRole allows owner, blocks renter with 403, and blocks suspended owner with 403', async () => {
    const { app } = createTestUserApp({ tokenUsers, seedUsers: baseSeed })

    const renterRes = await sendRequest(app, 'GET', '/api/owner-only', { token: 'renter-token' })
    assert.equal(renterRes.status, 403)
    assert.equal(renterRes.body.error.code, 'FORBIDDEN')

    const suspendedRes = await sendRequest(app, 'GET', '/api/owner-only', { token: 'suspended-token' })
    assert.equal(suspendedRes.status, 403)
    assert.equal(suspendedRes.body.error.code, 'ACCOUNT_SUSPENDED')

    const ownerRes = await sendRequest(app, 'GET', '/api/owner-only', { token: 'owner-token' })
    assert.equal(ownerRes.status, 200)
    assert.equal(ownerRes.body.data.allowed, true)
  })
})
