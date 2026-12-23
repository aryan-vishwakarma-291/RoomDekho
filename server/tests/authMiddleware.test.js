import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import express from 'express'
import { normalizePrivateKey } from '../src/config/env.js'
import { createVerifyFirebaseToken, extractBearerToken } from '../src/middleware/auth.js'
import { errorHandler } from '../src/middleware/errorHandler.js'

function createTestApp(verifyToken) {
  const app = express()
  const verifyMiddleware = createVerifyFirebaseToken({ verifyToken })

  app.get('/protected', verifyMiddleware, (req, res) => {
    res.status(200).json({
      success: true,
      data: { firebaseUser: req.firebaseUser },
    })
  })

  app.use(errorHandler)
  return app
}

async function requestProtected(app, headers = {}) {
  const srv = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance))
  })
  const { port } = srv.address()
  try {
    const response = await fetch(`http://127.0.0.1:${port}/protected`, { headers })
    const body = await response.json()
    return { status: response.status, body }
  } finally {
    await new Promise((resolve) => srv.close(resolve))
  }
}

describe('normalizePrivateKey', () => {
  it('replaces escaped newlines and strips surrounding double quotes', () => {
    const raw = '"-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----\\n"'
    assert.equal(
      normalizePrivateKey(raw),
      '-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n',
    )
  })

  it('returns empty string for missing values', () => {
    assert.equal(normalizePrivateKey(undefined), '')
    assert.equal(normalizePrivateKey(''), '')
  })
})

describe('extractBearerToken', () => {
  it('rejects missing header', () => {
    const result = extractBearerToken(undefined)
    assert.equal(result.token, null)
    assert.equal(result.errorCode, 'AUTH_MISSING_TOKEN')
  })

  it('rejects non-Bearer scheme and malformed headers', () => {
    assert.equal(extractBearerToken('Basic abc123').errorCode, 'AUTH_INVALID_HEADER')
    assert.equal(extractBearerToken('Bearer').errorCode, 'AUTH_INVALID_HEADER')
    assert.equal(extractBearerToken('Bearer a b').errorCode, 'AUTH_INVALID_HEADER')
  })

  it('extracts token for valid Bearer header', () => {
    const result = extractBearerToken('Bearer valid-token-123')
    assert.equal(result.token, 'valid-token-123')
    assert.equal(result.errorCode, null)
  })
})

describe('verifyFirebaseToken middleware', () => {
  it('returns 401 AUTH_MISSING_TOKEN when Authorization header is absent', async () => {
    const app = createTestApp(async () => {
      throw new Error('should not be called')
    })
    const { status, body } = await requestProtected(app)
    assert.equal(status, 401)
    assert.equal(body.success, false)
    assert.equal(body.error.code, 'AUTH_MISSING_TOKEN')
  })

  it('returns 401 AUTH_INVALID_HEADER for malformed Authorization header', async () => {
    const app = createTestApp(async () => {
      throw new Error('should not be called')
    })
    const { status, body } = await requestProtected(app, {
      Authorization: 'Token abc123',
    })
    assert.equal(status, 401)
    assert.equal(body.error.code, 'AUTH_INVALID_HEADER')
  })

  it('attaches verified firebaseUser fields and allows request for valid token', async () => {
    const app = createTestApp(async (token) => {
      assert.equal(token, 'good-token')
      return {
        uid: 'uid-123',
        email: 'Renter@Example.com',
        email_verified: true,
        name: 'Asha Rao',
        picture: 'https://example.com/avatar.png',
        role: 'admin', // Must NOT be trusted or copied into req.firebaseUser
      }
    })

    const { status, body } = await requestProtected(app, {
      Authorization: 'Bearer good-token',
    })
    assert.equal(status, 200)
    assert.equal(body.success, true)
    assert.deepEqual(body.data.firebaseUser, {
      uid: 'uid-123',
      email: 'renter@example.com',
      emailVerified: true,
      name: 'Asha Rao',
      picture: 'https://example.com/avatar.png',
    })
    assert.equal('role' in body.data.firebaseUser, false)
  })

  it('returns 401 AUTH_INVALID_TOKEN when decoded token has no uid', async () => {
    const app = createTestApp(async () => ({ email: 'nouid@example.com' }))
    const { status, body } = await requestProtected(app, {
      Authorization: 'Bearer missing-uid',
    })
    assert.equal(status, 401)
    assert.equal(body.error.code, 'AUTH_INVALID_TOKEN')
  })

  it('returns 401 AUTH_TOKEN_EXPIRED for expired tokens', async () => {
    const app = createTestApp(async () => {
      const err = new Error('expired')
      err.code = 'auth/id-token-expired'
      throw err
    })
    const { status, body } = await requestProtected(app, {
      Authorization: 'Bearer expired-token',
    })
    assert.equal(status, 401)
    assert.equal(body.error.code, 'AUTH_TOKEN_EXPIRED')
  })

  it('returns 401 AUTH_TOKEN_REVOKED for revoked tokens', async () => {
    const app = createTestApp(async () => {
      const err = new Error('revoked')
      err.code = 'auth/id-token-revoked'
      throw err
    })
    const { status, body } = await requestProtected(app, {
      Authorization: 'Bearer revoked-token',
    })
    assert.equal(status, 401)
    assert.equal(body.error.code, 'AUTH_TOKEN_REVOKED')
  })

  it('returns 401 AUTH_INVALID_TOKEN for invalid Firebase token errors', async () => {
    const app = createTestApp(async () => {
      const err = new Error('bad format')
      err.code = 'auth/argument-error'
      throw err
    })
    const { status, body } = await requestProtected(app, {
      Authorization: 'Bearer malformed',
    })
    assert.equal(status, 401)
    assert.equal(body.error.code, 'AUTH_INVALID_TOKEN')
  })

  it('returns 503 AUTH_NOT_CONFIGURED when Admin SDK credentials are absent', async () => {
    const app = createTestApp(async () => {
      const err = new Error('not configured')
      err.code = 'AUTH_NOT_CONFIGURED'
      err.statusCode = 503
      throw err
    })
    const { status, body } = await requestProtected(app, {
      Authorization: 'Bearer some-token',
    })
    assert.equal(status, 503)
    assert.equal(body.error.code, 'AUTH_NOT_CONFIGURED')
  })

  it('returns 500 via centralized errorHandler for unexpected errors', async () => {
    const app = createTestApp(async () => {
      throw new Error('unexpected internal failure')
    })
    const { status, body } = await requestProtected(app, {
      Authorization: 'Bearer boom-token',
    })
    assert.equal(status, 500)
    assert.equal(body.error.code, 'INTERNAL_SERVER_ERROR')
  })
})
