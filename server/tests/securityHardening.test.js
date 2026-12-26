import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import express from 'express'
import app from '../src/app.js'
import { parseClientOrigins } from '../src/config/env.js'
import { createRateLimiter } from '../src/middleware/rateLimit.js'

const SERVER_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

async function withServer(expressApp, run) {
  const server = expressApp.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const baseUrl = `http://127.0.0.1:${server.address().port}`
  try {
    await run(baseUrl)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

describe('Security headers, CORS, and health check compatibility', () => {
  it('sets Helmet security headers with cross-origin resource policy and removes X-Powered-By', async () => {
    await withServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`)
      assert.equal(res.status, 200)
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
      assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN')
      assert.equal(res.headers.get('cross-origin-resource-policy'), 'cross-origin')
      assert.equal(res.headers.get('x-powered-by'), null)
      assert.ok(res.headers.get('referrer-policy'))

      const body = await res.json()
      assert.equal(body.success, true)
      assert.equal(body.data.status, 'ok')
      // Health check is skipped by generalApiLimiter (no RateLimit header).
      assert.equal(res.headers.get('ratelimit'), null)
    })
  })

  it('preserves strict CORS allow/deny behavior and auth 401 guards', async () => {
    await withServer(app, async (baseUrl) => {
      const allowed = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'http://localhost:5173' },
      })
      assert.equal(allowed.status, 200)
      assert.equal(
        allowed.headers.get('access-control-allow-origin'),
        'http://localhost:5173',
      )

      const denied = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://evil.example' },
      })
      assert.equal(denied.status, 403)
      const deniedBody = await denied.json()
      assert.equal(deniedBody.error.code, 'CORS_FORBIDDEN')

      // Normal protected routes remain guarded with 401 and carry draft-7 RateLimit header.
      const unauth = await fetch(`${baseUrl}/api/users/me`)
      assert.equal(unauth.status, 401)
      assert.ok(unauth.headers.get('ratelimit'))
      assert.equal(unauth.headers.get('x-ratelimit-limit'), null)
    })
  })
})

describe('Rate limiting middleware', () => {
  it('returns consistent JSON 429 error envelope matching errorHandler when limit is exceeded', async () => {
    const testApp = express()
    const limiter = createRateLimiter({
      windowMs: 60_000,
      limit: 2,
      code: 'TEST_RATE_LIMIT',
      message: 'Slow down test.',
    })
    testApp.use('/api/test', limiter, (_req, res) => {
      res.status(200).json({ success: true, data: { ok: true } })
    })

    await withServer(testApp, async (baseUrl) => {
      assert.equal((await fetch(`${baseUrl}/api/test`)).status, 200)
      assert.equal((await fetch(`${baseUrl}/api/test`)).status, 200)

      const blocked = await fetch(`${baseUrl}/api/test`)
      assert.equal(blocked.status, 429)
      assert.ok(blocked.headers.get('ratelimit'))
      assert.equal(blocked.headers.get('x-ratelimit-limit'), null)

      const body = await blocked.json()
      assert.deepEqual(body, {
        success: false,
        error: {
          code: 'TEST_RATE_LIMIT',
          message: 'Slow down test.',
        },
      })
    })
  })

  it('throttles repeated POST /api/enquiries requests with HTTP 429 on real app.js', async () => {
    await withServer(app, async (baseUrl) => {
      // First 15 requests pass limiter and are rejected by auth middleware (401).
      for (let i = 0; i < 15; i += 1) {
        const res = await fetch(`${baseUrl}/api/enquiries`, { method: 'POST' })
        assert.equal(res.status, 401)
      }

      // 16th request is blocked by enquiryWriteLimiter before auth runs.
      const blocked = await fetch(`${baseUrl}/api/enquiries`, { method: 'POST' })
      assert.equal(blocked.status, 429)
      const body = await blocked.json()
      assert.equal(body.success, false)
      assert.equal(body.error.code, 'ENQUIRY_RATE_LIMIT_EXCEEDED')
    })
  })

  it('sets trust proxy to 1 in production mode for Render reverse proxy', () => {
    const output = execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        "const { default: prodApp } = await import('./src/app.js'); console.log(String(prodApp.get('trust proxy')));",
      ],
      {
        cwd: SERVER_ROOT,
        env: {
          ...process.env,
          NODE_ENV: 'production',
          CLIENT_ORIGIN: 'https://roomdekho.vercel.app/',
        },
        encoding: 'utf8',
      },
    )
    assert.equal(output.trim().split(/\r?\n/).at(-1), '1')
  })
})

describe('Production CLIENT_ORIGIN & JSON body error handling', () => {
  it('normalizes trailing slashes, supports comma-separated origins, and preserves dev defaults', () => {
    assert.deepEqual(
      parseClientOrigins(' https://roomdekho.vercel.app/ , https://admin.roomdekho.example/// ', {
        isProduction: true,
      }),
      ['https://roomdekho.vercel.app', 'https://admin.roomdekho.example'],
    )
    assert.deepEqual(parseClientOrigins('', { isProduction: false }), [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ])
    assert.throws(
      () => parseClientOrigins('', { isProduction: true }),
      /CLIENT_ORIGIN environment variable is required in production/i,
    )
    assert.throws(
      () => parseClientOrigins(' ,  , ', { isProduction: true }),
      /CLIENT_ORIGIN environment variable is required in production/i,
    )
  })

  it('fails fast on missing CLIENT_ORIGIN in production startup', () => {
    assert.throws(
      () => {
        execFileSync(
          process.execPath,
          ['--input-type=module', '-e', "await import('./src/config/env.js');"],
          {
            cwd: SERVER_ROOT,
            env: {
              ...process.env,
              NODE_ENV: 'production',
              CLIENT_ORIGIN: '',
            },
            encoding: 'utf8',
            stdio: 'pipe',
          },
        )
      },
      (err) =>
        err.status !== 0 &&
        /CLIENT_ORIGIN environment variable is required in production/i.test(
          err.stderr || '',
        ),
    )
  })

  it('returns HTTP 400 INVALID_JSON for malformed JSON and HTTP 413 PAYLOAD_TOO_LARGE for oversized JSON', async () => {
    await withServer(app, async (baseUrl) => {
      const malformedRes = await fetch(`${baseUrl}/api/listings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{ invalid json',
      })
      assert.equal(malformedRes.status, 400)
      const malformedBody = await malformedRes.json()
      assert.deepEqual(malformedBody, {
        success: false,
        error: {
          code: 'INVALID_JSON',
          message: 'Malformed JSON payload.',
        },
      })
      assert.equal('stack' in malformedBody.error, false)

      const oversizedPayload = JSON.stringify({ data: 'x'.repeat(120 * 1024) })
      const oversizedRes = await fetch(`${baseUrl}/api/listings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: oversizedPayload,
      })
      assert.equal(oversizedRes.status, 413)
      const oversizedBody = await oversizedRes.json()
      assert.deepEqual(oversizedBody, {
        success: false,
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload is too large.',
        },
      })
    })
  })
})
