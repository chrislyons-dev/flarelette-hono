# revocation — Code View

[← Back to Container](./chrislyons_dev_flarelette_hono.md) | [← Back to System](./README.md)

---

## Component Information

<table>
<tbody>
<tr>
<td><strong>Component</strong></td>
<td>revocation</td>
</tr>
<tr>
<td><strong>Container</strong></td>
<td>@chrislyons-dev/flarelette-hono</td>
</tr>
<tr>
<td><strong>Type</strong></td>
<td><code>module</code></td>
</tr>
<tr>
<td><strong>Description</strong></td>
<td>JTI blocklist — KV-backed token revocation

Provides immediate revocation of short-lived access tokens before their `exp` claim
is reached. Tokens are keyed as `revoke:<jti>` with a TTL equal to the remaining
token lifetime, so KV self-cleans without a separate purge job.

**When to enable**: Set `JWT_JTI_REVOCATION=true` when you need to invalidate tokens
on sign-out or duress events. Without this, tokens remain valid until expiry.

**Trade-off**: Each authenticated request incurs one KV read. For high-throughput
services, consider whether the revocation window (time-to-expiry) is acceptable
without a blocklist.</td>
</tr>
</tbody>
</table>

---

## Code Structure

### Class Diagram

![Class Diagram](./diagrams/structurizr-Classes_chrislyons_dev_flarelette_hono__revocation.png)

### Code Elements

<details>
<summary><strong>3 code element(s)</strong></summary>



#### Functions

##### `isKvStore()`

Type guard — confirms a value is a structurally compatible KV store

Used by authGuard to validate that the named binding is actually a KV namespace
and not a string, Fetcher, or undefined.

<table>
<tbody>
<tr>
<td><strong>Type</strong></td>
<td><code>function</code></td>
</tr>
<tr>
<td><strong>Visibility</strong></td>
<td><code>public</code></td>
</tr>
<tr>
<td><strong>Returns</strong></td>
<td><code>boolean</code></td>
</tr>
<tr>
<td><strong>Location</strong></td>
<td><code>C:/Users/chris/git/flarelette-hono/src/revocation.ts:40</code></td>
</tr>
</tbody>
</table>

**Parameters:**

- `value`: <code>unknown</code>

---
##### `isRevoked()`

Check whether a JTI is present in the revocation blocklist

Returns `true` if the token has been explicitly revoked.
A `null` result from KV is treated as "not revoked".

<table>
<tbody>
<tr>
<td><strong>Type</strong></td>
<td><code>function</code></td>
</tr>
<tr>
<td><strong>Visibility</strong></td>
<td><code>public</code></td>
</tr>
<tr>
<td><strong>Async</strong></td>
<td>Yes</td>
</tr>
<tr>
<td><strong>Returns</strong></td>
<td><code>Promise<boolean></code></td>
</tr>
<tr>
<td><strong>Location</strong></td>
<td><code>C:/Users/chris/git/flarelette-hono/src/revocation.ts:58</code></td>
</tr>
</tbody>
</table>

**Parameters:**

- `jti`: <code>string</code> — - The JWT ID claim to check- `kv`: <code>import("C:/Users/chris/git/flarelette-hono/src/revocation").KvStore</code> — - KV namespace binding

---
##### `revokeJti()`

Add a JTI to the revocation blocklist

TTL is set to the token's remaining lifetime (`exp - now`), clamped to a minimum
of 1 second. Falls back to 86400 seconds (24 hours) when `exp` is absent.
KV automatically removes the entry after TTL, keeping the blocklist lean.

<table>
<tbody>
<tr>
<td><strong>Type</strong></td>
<td><code>function</code></td>
</tr>
<tr>
<td><strong>Visibility</strong></td>
<td><code>public</code></td>
</tr>
<tr>
<td><strong>Async</strong></td>
<td>Yes</td>
</tr>
<tr>
<td><strong>Returns</strong></td>
<td><code>Promise<void></code></td>
</tr>
<tr>
<td><strong>Location</strong></td>
<td><code>C:/Users/chris/git/flarelette-hono/src/revocation.ts:73</code></td>
</tr>
</tbody>
</table>

**Parameters:**

- `jti`: <code>string</code> — - The JWT ID claim to revoke- `kv`: <code>import("C:/Users/chris/git/flarelette-hono/src/revocation").KvStore</code> — - KV namespace binding- `exp`: <code>number</code> — - Token expiration (Unix timestamp). Used to calculate TTL.

---

</details>

---

<div align="center">
<sub><a href="./chrislyons_dev_flarelette_hono.md">← Back to Container</a> | <a href="./README.md">← Back to System</a> | Generated with <a href="https://github.com/chrislyons-dev/archlette">Archlette</a></sub>
</div>
