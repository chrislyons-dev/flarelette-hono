/**
 * JTI blocklist — KV-backed token revocation
 *
 * Provides immediate revocation of short-lived access tokens before their `exp` claim
 * is reached. Tokens are keyed as `revoke:<jti>` with a TTL equal to the remaining
 * token lifetime, so KV self-cleans without a separate purge job.
 *
 * **When to enable**: Set `JWT_JTI_REVOCATION=true` when you need to invalidate tokens
 * on sign-out or duress events. Without this, tokens remain valid until expiry.
 *
 * **Trade-off**: Each authenticated request incurs one KV read. For high-throughput
 * services, consider whether the revocation window (time-to-expiry) is acceptable
 * without a blocklist.
 *
 * @module revocation
 *
 */

/**
 * Minimal structural interface for a Cloudflare KV namespace
 *
 * Avoids a hard dependency on `@cloudflare/workers-types` while remaining
 * compatible with any real `KVNamespace` binding at runtime.
 */
export interface KvStore {
  get(key: string): Promise<string | null>
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>
}

const KEY_PREFIX = 'revoke:'

/**
 * Type guard — confirms a value is a structurally compatible KV store
 *
 * Used by authGuard to validate that the named binding is actually a KV namespace
 * and not a string, Fetcher, or undefined.
 *
 * @internal
 */
export function isKvStore(value: unknown): value is KvStore {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>)['get'] === 'function' &&
    typeof (value as Record<string, unknown>)['put'] === 'function'
  )
}

/**
 * Check whether a JTI is present in the revocation blocklist
 *
 * Returns `true` if the token has been explicitly revoked.
 * A `null` result from KV is treated as "not revoked".
 *
 * @param jti - The JWT ID claim to check
 * @param kv - KV namespace binding
 */
export async function isRevoked(jti: string, kv: KvStore): Promise<boolean> {
  return (await kv.get(`${KEY_PREFIX}${jti}`)) !== null
}

/**
 * Add a JTI to the revocation blocklist
 *
 * TTL is set to the token's remaining lifetime (`exp - now`), clamped to a minimum
 * of 1 second. Falls back to 86400 seconds (24 hours) when `exp` is absent.
 * KV automatically removes the entry after TTL, keeping the blocklist lean.
 *
 * @param jti - The JWT ID claim to revoke
 * @param kv - KV namespace binding
 * @param exp - Token expiration (Unix timestamp). Used to calculate TTL.
 */
export async function revokeJti(jti: string, kv: KvStore, exp?: number): Promise<void> {
  const ttl = exp !== undefined ? Math.max(1, exp - Math.floor(Date.now() / 1000)) : 86400
  await kv.put(`${KEY_PREFIX}${jti}`, '1', { expirationTtl: ttl })
}
