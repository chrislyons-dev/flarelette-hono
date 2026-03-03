# @chrislyons-dev/flarelette-hono

[← Back to System Overview](./README.md)

---

## Container Context

![Container Diagram](./diagrams/structurizr-Containers.png)

---

## Container Information

<table>
<tbody>
<tr>
<td><strong>Name</strong></td>
<td>@chrislyons-dev/flarelette-hono</td>
</tr>
<tr>
<td><strong>Type</strong></td>
<td><code>Service</code></td>
</tr>
<tr>
<td><strong>Description</strong></td>
<td>Type-safe JWT authentication middleware for Hono on Cloudflare Workers</td>
</tr>
<tr>
<td><strong>Tags</strong></td>
<td><code>Auto-generated</code></td>
</tr>
</tbody>
</table>

---

## Components


### Component View

![Component Diagram](./diagrams/structurizr-Components__chrislyons_dev_flarelette_hono.png)

### Component Details

<table>
<thead>
<tr>
<th>Component</th>
<th>Type</th>
<th>Description</th>
<th>Code</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>main</strong></td>
<td><code>module</code></td>
<td>flarelette-hono - Type-safe JWT authentication middleware for Hono

Framework adapter for Cloudflare Workers built on Hono + Flarelette JWT.
Provides declarative JWT authentication and policy enforcement.</td>
<td><a href="./chrislyons_dev_flarelette_hono__main.md">View →</a></td>
</tr>
<tr>
<td><strong>logging</strong></td>
<td><code>module</code></td>
<td>Structured logging for Hono applications

Provides ADR-0013 compliant structured logging using hono-pino.
This is a thin wrapper that configures pino with the correct schema
for polyglot microservice consistency.</td>
<td><a href="./chrislyons_dev_flarelette_hono__logging.md">View →</a></td>
</tr>
<tr>
<td><strong>middleware</strong></td>
<td><code>module</code></td>
<td>Authentication middleware for Hono

Provides JWT authentication and authorization for Hono applications on Cloudflare Workers.</td>
<td><a href="./chrislyons_dev_flarelette_hono__middleware.md">View →</a></td>
</tr>
<tr>
<td><strong>policy-builder</strong></td>
<td><code>module</code></td>
<td>Policy builder for declarative JWT authorization

Provides fluent API for constructing authorization policies based on JWT claims.</td>
<td><a href="./chrislyons_dev_flarelette_hono__policy_builder.md">View →</a></td>
</tr>
<tr>
<td><strong>revocation</strong></td>
<td><code>module</code></td>
<td>JTI blocklist — KV-backed token revocation

Provides immediate revocation of short-lived access tokens before their `exp` claim
is reached. Tokens are keyed as `revoke:<jti>` with a TTL equal to the remaining
token lifetime, so KV self-cleans without a separate purge job.

**When to enable**: Set `JWT_JTI_REVOCATION=true` when you need to invalidate tokens
on sign-out or duress events. Without this, tokens remain valid until expiry.

**Trade-off**: Each authenticated request incurs one KV read. For high-throughput
services, consider whether the revocation window (time-to-expiry) is acceptable
without a blocklist.</td>
<td><a href="./chrislyons_dev_flarelette_hono__revocation.md">View →</a></td>
</tr>
<tr>
<td><strong>types</strong></td>
<td><code>module</code></td>
<td>Type definitions for flarelette-hono

Re-exports types from</td>
<td><a href="./chrislyons_dev_flarelette_hono__types.md">View →</a></td>
</tr>
</tbody>
</table>


---

<div align="center">
<sub><a href="./README.md">← Back to System Overview</a> | Generated with <a href="https://github.com/chrislyons-dev/archlette">Archlette</a></sub>
</div>
