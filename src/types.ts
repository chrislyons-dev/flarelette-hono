/**
 * Type definitions for flarelette-hono
 *
 * Re-exports types from @chrislyons-dev/flarelette-jwt and defines Hono-specific types.
 *
 * @module types
 *
 */

// Local type imports needed for interface definitions in this file
import type { JwtPayload } from '@chrislyons-dev/flarelette-jwt'

// Re-export jwt types needed by hono consumers
export type {
  JwtPayload,
  WorkerEnv,
  // Verify config types — needed for authGuardWithConfig
  HS512Config,
  EdDSAVerifyConfig,
  ES512VerifyConfig,
  JWKSUrlVerifyConfig,
  VerifyConfig,
} from '@chrislyons-dev/flarelette-jwt'

/**
 * Hono environment interface for type-safe context
 *
 * Generic type that allows services to specify their own binding types
 * while automatically including WorkerEnv for JWT configuration.
 * Uses intersection to merge custom bindings with required JWT environment.
 *
 * @template T - Custom bindings type (defaults to empty record)
 *
 * @example
 * ```typescript
 * // Custom bindings are automatically merged with WorkerEnv
 * interface CustomBindings {
 *   DB: D1Database
 *   BUCKET: R2Bucket
 *   GATEWAY: Fetcher
 *   API_KEY: string
 * }
 *
 * const app = new Hono<HonoEnv<CustomBindings>>()
 *
 * // Access both custom and JWT bindings in handlers
 * app.get('/data', authGuard(), async (c) => {
 *   const db = c.env.DB           // CustomBindings
 *   const iss = c.env.JWT_ISS     // WorkerEnv
 *   const auth = c.get('auth')    // JwtPayload
 *   return c.json({ ok: true })
 * })
 * ```
 */
/**
 * Authenticated request context — extends JwtPayload with server-side security metadata
 *
 * `isDuress` is set by your server when a duress passkey assertion is detected (e.g. a
 * panic PIN). Clients never set this claim; authGuard narrows it to `boolean | undefined`
 * so app code can branch without casting.
 *
 * @example
 * ```typescript
 * app.get('/data', authGuard(), (c) => {
 *   const auth = c.get('auth')
 *   if (auth.isDuress) {
 *     return c.json({ data: [] })  // decoy response
 *   }
 *   return c.json({ data: sensitiveData })
 * })
 * ```
 */
export interface AuthContext extends JwtPayload {
  /** Set server-side when a duress passkey assertion is detected. Never set by clients. */
  isDuress?: boolean
}

/**
 * JTI revocation environment variables
 *
 * Include these in your Worker's wrangler.toml vars when using authGuard with
 * JTI revocation enabled. The KV namespace itself belongs in your custom bindings `T`.
 *
 * @example
 * ```toml
 * [[kv_namespaces]]
 * binding = "JWT_REVOKE_STORE"
 * id = "<namespace-id>"
 *
 * [vars]
 * JWT_JTI_REVOCATION = "true"
 * JWT_JTI_KV_BINDING = "JWT_REVOKE_STORE"
 * ```
 */
export interface RevocationEnv {
  /** Set to "true" to enable KV-backed JTI revocation on every authenticated request */
  JWT_JTI_REVOCATION?: string
  /** Name of the KV namespace binding that holds the JTI blocklist */
  JWT_JTI_KV_BINDING?: string
}

export interface HonoEnv<T = Record<string, never>> {
  Bindings: T & import('@chrislyons-dev/flarelette-jwt').WorkerEnv & RevocationEnv
  Variables: {
    // Injected by authGuard middleware after successful authentication
    auth: AuthContext
  }
}

/**
 * Policy evaluation result - discriminated union for type-safe error handling
 */
export type PolicyResult = { success: true } | { success: false; reason: string }

/**
 * Authorization policy interface
 *
 * Policies evaluate JWT claims to determine if access should be granted.
 */
export interface Policy {
  /**
   * Evaluate policy against JWT payload
   *
   * @param payload - Verified JWT payload to evaluate
   * @returns PolicyResult indicating success or failure with reason
   */
  evaluate(payload: import('@chrislyons-dev/flarelette-jwt').JwtPayload): PolicyResult
}

/**
 * Policy builder interface for fluent API construction
 */
export interface PolicyBuilder {
  /**
   * Require at least one of the specified roles
   *
   * Checks the `roles` claim (string array) in the JWT payload.
   *
   * @param roles - Role names to check (at least one must match)
   */
  rolesAny(...roles: string[]): PolicyBuilder

  /**
   * Require all of the specified roles
   *
   * Checks the `roles` claim (string array) in the JWT payload.
   *
   * @param roles - Role names to check (all must match)
   */
  rolesAll(...roles: string[]): PolicyBuilder

  /**
   * Require at least one of the specified permissions
   *
   * Checks the `permissions` claim (string array) in the JWT payload.
   *
   * @param permissions - Permission names to check (at least one must match)
   */
  needAny(...permissions: string[]): PolicyBuilder

  /**
   * Require all of the specified permissions
   *
   * Checks the `permissions` claim (string array) in the JWT payload.
   *
   * @param permissions - Permission names to check (all must match)
   */
  needAll(...permissions: string[]): PolicyBuilder

  /**
   * Build the final policy
   *
   * @returns Immutable Policy instance
   */
  build(): Policy
}
