/**
 * flarelette-hono - Type-safe JWT authentication middleware for Hono
 *
 * Framework adapter for Cloudflare Workers built on Hono + Flarelette JWT.
 * Provides declarative JWT authentication and policy enforcement.
 *
 * @example
 * ```typescript
 * import { Hono } from 'hono'
 * import { authGuard, policy } from '@chrislyons-dev/flarelette-hono'
 * import type { HonoEnv } from '@chrislyons-dev/flarelette-hono'
 *
 * const app = new Hono<HonoEnv>()
 *
 * // Authentication only
 * app.get('/protected', authGuard(), async (c) => {
 *   const auth = c.get('auth')
 *   return c.json({ user: auth.sub })
 * })
 *
 * // With authorization policy
 * const adminPolicy = policy()
 *   .rolesAny('admin')
 *   .needAll('write:users')
 *   .build()
 *
 * app.get('/admin', authGuard(adminPolicy), async (c) => {
 *   return c.json({ admin: true })
 * })
 * ```
 *
 * @module main
 * @uses middleware authentication middleware
 * @uses policy-builder policy builder
 * @uses logging structured logging middleware
 *
 */

// Core middleware
export { authGuard, authGuardWithConfig } from './middleware.js'

// Token revocation (KV-backed JTI blocklist)
export { revokeJti } from './revocation.js'
export type { KvStore } from './revocation.js'

// Configuration helpers (re-export from flarelette-jwt)
export { createHS512Config, createEdDSAVerifyConfig } from '@chrislyons-dev/flarelette-jwt'

// Policy builder
export { policy } from './policy.js'

// Structured logging (optional - requires hono-pino + pino)
export { createLogger } from './logging.js'
export type { Logger, LoggerOptions } from './logging.js'

// Type exports
export type {
  HonoEnv,
  AuthContext,
  Policy,
  PolicyBuilder,
  PolicyResult,
  // Re-export types from flarelette-jwt
  JwtPayload,
  ActorClaim,
  WorkerEnv,
  AlgType,
  JwtValue,
  JwtHeader,
  JwtProfile,
  ParsedJwt,
  Fetcher,
  JWKSResponse,
  EnvBag,
  // Explicit configuration types
  BaseJwtConfig,
  HS512Config,
  EdDSAVerifyConfig,
  VerifyConfig,
} from './types.js'
