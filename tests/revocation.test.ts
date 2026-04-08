/**
 * JTI revocation tests
 *
 * Covers the KV-backed blocklist module and authGuard revocation integration.
 * Target: 100% coverage of revocation.ts, full authGuard revocation paths.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { Hono } from 'hono'
import { authGuard } from '../src/index.js'
import { isRevoked, revokeJti } from '../src/revocation.js'
import type { KvStore } from '../src/revocation.js'
import type { HonoEnv } from '../src/index.js'
import { createTestToken, createMockToken } from './fixtures/tokens.js'
import { createMockEnv, createMockKv } from './fixtures/mockEnv.js'

// ─── revokeJti unit tests ────────────────────────────────────────────────────

describe('revokeJti', () => {
  it('should write revoke:<jti> key with value "1"', async () => {
    const puts: Array<{ key: string; value: string; options?: { expirationTtl?: number } }> = []
    const kv: KvStore = {
      get(): Promise<string | null> {
        return Promise.resolve(null)
      },
      put(key, value, options): Promise<void> {
        puts.push({ key, value, options })
        return Promise.resolve()
      },
    }

    await revokeJti('abc-123', kv)

    expect(puts).toHaveLength(1)
    expect(puts[0]!.key).toBe('revoke:abc-123')
    expect(puts[0]!.value).toBe('1')
  })

  it('should set TTL to remaining token lifetime when exp is provided', async () => {
    const puts: Array<{ key: string; value: string; options?: { expirationTtl?: number } }> = []
    const kv: KvStore = {
      get(): Promise<string | null> {
        return Promise.resolve(null)
      },
      put(key, value, options): Promise<void> {
        puts.push({ key, value, options })
        return Promise.resolve()
      },
    }

    const now = Math.floor(Date.now() / 1000)
    const exp = now + 600 // 10 minutes from now

    await revokeJti('token-jti', kv, exp)

    const ttl = puts[0]?.options?.expirationTtl
    expect(ttl).toBeDefined()
    // TTL should be ~600 seconds (allow a few seconds of variance)
    expect(ttl).toBeGreaterThanOrEqual(598)
    expect(ttl).toBeLessThanOrEqual(600)
  })

  it('should clamp TTL to minimum 1 second when token is nearly expired', async () => {
    const puts: Array<{ key: string; value: string; options?: { expirationTtl?: number } }> = []
    const kv: KvStore = {
      get(): Promise<string | null> {
        return Promise.resolve(null)
      },
      put(key, value, options): Promise<void> {
        puts.push({ key, value, options })
        return Promise.resolve()
      },
    }

    const now = Math.floor(Date.now() / 1000)
    const exp = now - 10 // already expired

    await revokeJti('near-expiry-jti', kv, exp)

    expect(puts[0]?.options?.expirationTtl).toBe(1)
  })

  it('should use 86400 second fallback TTL when exp is absent', async () => {
    const puts: Array<{ key: string; value: string; options?: { expirationTtl?: number } }> = []
    const kv: KvStore = {
      get(): Promise<string | null> {
        return Promise.resolve(null)
      },
      put(key, value, options): Promise<void> {
        puts.push({ key, value, options })
        return Promise.resolve()
      },
    }

    await revokeJti('no-exp-jti', kv)

    expect(puts[0]?.options?.expirationTtl).toBe(86400)
  })
})

// ─── isRevoked unit tests ─────────────────────────────────────────────────────

describe('isRevoked', () => {
  it('should return true when key is present', async () => {
    const kv = createMockKv()
    await kv.put('revoke:some-jti', '1')

    expect(await isRevoked('some-jti', kv)).toBe(true)
  })

  it('should return false when key is absent', async () => {
    const kv = createMockKv()

    expect(await isRevoked('nonexistent-jti', kv)).toBe(false)
  })

  it('should not confuse different JTIs', async () => {
    const kv = createMockKv()
    await kv.put('revoke:jti-a', '1')

    expect(await isRevoked('jti-a', kv)).toBe(true)
    expect(await isRevoked('jti-b', kv)).toBe(false)
  })
})

// ─── authGuard + revocation integration ──────────────────────────────────────

describe('authGuard with JWT_JTI_REVOCATION', () => {
  describe('revocation disabled (default)', () => {
    it('should accept tokens without jti when revocation is not enabled', async () => {
      const env = createMockEnv()
      const app = new Hono<HonoEnv>()

      app.get('/data', authGuard(), (c) => c.json({ ok: true }))

      // Token without jti — sign() now auto-generates jti, so use createMockToken
      // (direct jose signing) to produce a token that intentionally omits it.
      // Secret must match the mock env's decoded HS512 secret ('a' * 64 bytes).
      const token = await createMockToken({ sub: 'user-1', iss: env.JWT_ISS, aud: env.JWT_AUD, exp: Math.floor(Date.now() / 1000) + 3600 }, 'a'.repeat(64))

      const res = await app.request('/data', { headers: { Authorization: `Bearer ${token}` } }, env)

      expect(res.status).toBe(200)
    })
  })

  describe('revocation enabled', () => {
    let baseEnv: ReturnType<typeof createMockEnv>
    let mockKv: KvStore

    beforeEach(() => {
      baseEnv = createMockEnv()
      mockKv = createMockKv()
    })

    function makeEnv(overrides?: Record<string, unknown>): Record<string, unknown> {
      return {
        ...baseEnv,
        JWT_JTI_REVOCATION: 'true',
        JWT_JTI_KV_BINDING: 'JWT_REVOKE_STORE',
        JWT_REVOKE_STORE: mockKv,
        ...overrides,
      }
    }

    it('should reject tokens without jti with 401', async () => {
      const env = makeEnv()
      const app = new Hono<HonoEnv>()
      app.get('/data', authGuard(), (c) => c.json({ ok: true }))

      // Token without jti — sign() now auto-generates jti, so use createMockToken
      // (direct jose signing) to produce a token that intentionally omits it.
      // Secret must match the mock env's decoded HS512 secret ('a' * 64 bytes).
      const token = await createMockToken({ sub: 'user-1', iss: baseEnv.JWT_ISS, aud: baseEnv.JWT_AUD, exp: Math.floor(Date.now() / 1000) + 3600 }, 'a'.repeat(64))

      const res = await app.request('/data', { headers: { Authorization: `Bearer ${token}` } }, env)

      expect(res.status).toBe(401)
      const body = await res.json()
      expect(body).toMatchObject({ error: 'unauthorized' })
    })

    it('should accept tokens with jti that are not blocklisted', async () => {
      const env = makeEnv()
      const app = new Hono<HonoEnv>()
      app.get('/data', authGuard(), (c) => c.json({ ok: true }))

      const token = await createTestToken({ sub: 'user-1', jti: 'fresh-jti' }, baseEnv)

      const res = await app.request('/data', { headers: { Authorization: `Bearer ${token}` } }, env)

      expect(res.status).toBe(200)
    })

    it('should reject blocklisted jti with 401', async () => {
      const env = makeEnv()
      const app = new Hono<HonoEnv>()
      app.get('/data', authGuard(), (c) => c.json({ ok: true }))

      // Pre-populate blocklist
      await mockKv.put('revoke:blocked-jti', '1')

      const token = await createTestToken({ sub: 'user-1', jti: 'blocked-jti' }, baseEnv)

      const res = await app.request('/data', { headers: { Authorization: `Bearer ${token}` } }, env)

      expect(res.status).toBe(401)
      const body = await res.json()
      expect(body).toMatchObject({ error: 'unauthorized' })
    })

    it('should not cross-contaminate different JTIs', async () => {
      const env = makeEnv()
      const app = new Hono<HonoEnv>()
      app.get('/data', authGuard(), (c) => c.json({ ok: true }))

      await mockKv.put('revoke:bad-jti', '1')

      const goodToken = await createTestToken({ sub: 'user-2', jti: 'good-jti' }, baseEnv)
      const badToken = await createTestToken({ sub: 'user-1', jti: 'bad-jti' }, baseEnv)

      const [goodRes, badRes] = await Promise.all([
        app.request('/data', { headers: { Authorization: `Bearer ${goodToken}` } }, env),
        app.request('/data', { headers: { Authorization: `Bearer ${badToken}` } }, env),
      ])

      expect(goodRes.status).toBe(200)
      expect(badRes.status).toBe(401)
    })
  })

  describe('duress auto-revocation', () => {
    let baseEnv: ReturnType<typeof createMockEnv>
    let mockKv: KvStore

    beforeEach(() => {
      baseEnv = createMockEnv()
      mockKv = createMockKv()
    })

    function makeEnv(overrides?: Record<string, unknown>): Record<string, unknown> {
      return {
        ...baseEnv,
        JWT_JTI_REVOCATION: 'true',
        JWT_JTI_KV_BINDING: 'JWT_REVOKE_STORE',
        JWT_REVOKE_STORE: mockKv,
        ...overrides,
      }
    }

    it('should complete the handler normally on first duress request', async () => {
      const env = makeEnv()
      const app = new Hono<HonoEnv>()
      const handlerCalled = { value: false }

      app.get('/secure', authGuard(), (c) => {
        handlerCalled.value = true
        return c.json({ decoy: true })
      })

      const token = await createTestToken(
        { sub: 'user-duress', jti: 'duress-jti', isDuress: true },
        baseEnv
      )

      const res = await app.request(
        '/secure',
        { headers: { Authorization: `Bearer ${token}` } },
        env
      )

      expect(res.status).toBe(200)
      expect(handlerCalled.value).toBe(true)
      const body = await res.json()
      expect(body).toEqual({ decoy: true })
    })

    it('should auto-revoke the JTI after a duress request completes', async () => {
      const env = makeEnv()
      const app = new Hono<HonoEnv>()
      app.get('/secure', authGuard(), (c) => c.json({ ok: true }))

      const token = await createTestToken(
        { sub: 'user-duress', jti: 'duress-jti-2', isDuress: true },
        baseEnv
      )

      // First request — duress token, handler runs, JTI auto-revoked after
      const firstRes = await app.request(
        '/secure',
        { headers: { Authorization: `Bearer ${token}` } },
        env
      )
      expect(firstRes.status).toBe(200)

      // JTI should now be in the blocklist
      expect(await isRevoked('duress-jti-2', mockKv)).toBe(true)

      // Second request with the same token — should be rejected
      const secondRes = await app.request(
        '/secure',
        { headers: { Authorization: `Bearer ${token}` } },
        env
      )
      expect(secondRes.status).toBe(401)
    })

    it('should not auto-revoke when isDuress is false', async () => {
      const env = makeEnv()
      const app = new Hono<HonoEnv>()
      app.get('/secure', authGuard(), (c) => c.json({ ok: true }))

      const token = await createTestToken({ sub: 'user-normal', jti: 'normal-jti' }, baseEnv)

      await app.request('/secure', { headers: { Authorization: `Bearer ${token}` } }, env)

      expect(await isRevoked('normal-jti', mockKv)).toBe(false)
    })

    it('should not auto-revoke when revocation is disabled even if isDuress is set', async () => {
      // Revocation disabled — no KV binding in env
      const env = { ...baseEnv }
      const app = new Hono<HonoEnv>()
      app.get('/secure', authGuard(), (c) => c.json({ ok: true }))

      const token = await createTestToken(
        { sub: 'user-duress', jti: 'duress-no-revoke', isDuress: true },
        baseEnv
      )

      const res = await app.request(
        '/secure',
        { headers: { Authorization: `Bearer ${token}` } },
        env
      )

      // Handler completes normally — revocation disabled, no KV write
      expect(res.status).toBe(200)
    })
  })

  describe('configuration errors', () => {
    it('should throw when JWT_JTI_KV_BINDING is missing', async () => {
      const env = {
        ...createMockEnv(),
        JWT_JTI_REVOCATION: 'true',
        // JWT_JTI_KV_BINDING intentionally missing
      }
      const app = new Hono<HonoEnv>()
      app.get('/data', authGuard(), (c) => c.json({ ok: true }))

      const token = await createTestToken({ sub: 'user-1', jti: 'some-jti' }, createMockEnv())

      await expect(
        app.request('/data', { headers: { Authorization: `Bearer ${token}` } }, env)
      ).resolves.toMatchObject({ status: 500 })
    })

    it('should throw when the named binding is not a KV namespace', async () => {
      const env = {
        ...createMockEnv(),
        JWT_JTI_REVOCATION: 'true',
        JWT_JTI_KV_BINDING: 'NOT_A_KV',
        NOT_A_KV: 'just-a-string', // Not a KvStore
      }
      const app = new Hono<HonoEnv>()
      app.get('/data', authGuard(), (c) => c.json({ ok: true }))

      const token = await createTestToken({ sub: 'user-1', jti: 'some-jti' }, createMockEnv())

      await expect(
        app.request('/data', { headers: { Authorization: `Bearer ${token}` } }, env)
      ).resolves.toMatchObject({ status: 500 })
    })

    it('should throw when the named binding is absent from env', async () => {
      const env = {
        ...createMockEnv(),
        JWT_JTI_REVOCATION: 'true',
        JWT_JTI_KV_BINDING: 'MISSING_BINDING',
        // MISSING_BINDING is not in env at all
      }
      const app = new Hono<HonoEnv>()
      app.get('/data', authGuard(), (c) => c.json({ ok: true }))

      const token = await createTestToken({ sub: 'user-1', jti: 'some-jti' }, createMockEnv())

      await expect(
        app.request('/data', { headers: { Authorization: `Bearer ${token}` } }, env)
      ).resolves.toMatchObject({ status: 500 })
    })
  })
})

// ─── isKvStore type guard (tested via makeEnv bad binding) ───────────────────
// Covered by config error tests above — isKvStore returns false for strings,
// undefined, objects without get/put, and null.

describe('isKvStore type guard', () => {
  it('should return true for a valid KvStore', async () => {
    // Tested indirectly via successful revocation paths above.
    // Direct import test for completeness:
    const { isKvStore: guard } = await import('../src/revocation.js')
    const kv = createMockKv()
    expect(guard(kv)).toBe(true)
  })

  it('should return false for non-object values', async () => {
    const { isKvStore: guard } = await import('../src/revocation.js')
    expect(guard(null)).toBe(false)
    expect(guard(undefined)).toBe(false)
    expect(guard('string')).toBe(false)
    expect(guard(42)).toBe(false)
  })

  it('should return false for objects missing get or put', async () => {
    const { isKvStore: guard } = await import('../src/revocation.js')
    expect(guard({ get: vi.fn() })).toBe(false) // missing put
    expect(guard({ put: vi.fn() })).toBe(false) // missing get
    expect(guard({})).toBe(false)
  })
})
