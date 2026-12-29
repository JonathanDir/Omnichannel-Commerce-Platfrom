# API surface implemented so far

Base URL: `http://localhost:4000/api/v1` in local development. These are IPTEKNESIA application endpoints, not marketplace endpoints.

| Method | Path | Access | Behavior |
|---|---|---|---|
| GET | `/health` | Public | API health and explicit mock/live flags |
| GET | `/integrations/capabilities` | Public | Per-channel capability placeholders; no API access is claimed |
| POST | `/auth/login` | Public, trusted Origin required | Verify workspace/email/password and set opaque HttpOnly session cookie |
| GET | `/auth/providers` | Public | Report whether Google OAuth and the selected password-reset email provider are configured; Mailtrap sandbox counts only outside production |
| POST | `/auth/register` | Public, trusted Origin required | Record an access request as a pending Viewer; does not grant workspace access |
| POST | `/auth/forgot-password` | Public, trusted Origin required | Return neutral acceptance and send a one-time reset link when Resend is configured |
| POST | `/auth/reset-password` | Public, trusted Origin required | Consume a valid one-time token, update password, revoke existing sessions |
| GET | `/auth/google/start?workspaceSlug=` | Public | Begin Google authorization-code/PKCE flow; callback URI is `${API_URL}/api/v1/auth/google/callback` |
| GET | `/auth/google/callback` | OAuth callback | Validate state/nonce/Google identity and set an approved user's session |
| GET | `/auth/me` | Session cookie | Return current user and workspace |
| POST | `/auth/logout` | Session cookie, trusted Origin required | Revoke this server-side session and clear cookie |
| GET | `/inventory/products` | Session cookie, tenant scoped | Read Master SKU inventory from the default logical stock pool |
| POST | `/inventory/products/:productId/adjustments` | Owner/admin session, tenant scoped, trusted Origin and `Idempotency-Key` required | Atomic adjustment, balance version, immutable movement, audit event and outbox event |
| PATCH | `/inventory/products/:productId/buffer` | Owner/admin/inventory-staff session | Set safety buffer if available stock stays nonnegative; audit and outbox |
| GET | `/inventory/reservations?state=` | Session, tenant scoped | Read reservation history |
| GET | `/inventory/movements?productId=&poolId=` | Session, tenant scoped | Read the latest append-only movements |
| POST | `/inventory/products/:productId/reservations` | Owner/admin/manager/inventory-staff session | Reserve available stock by reference using transaction, ledger movement and idempotency key |
| POST | `/inventory/reservations/:reservationId/release` | Inventory write role | Release active reserved quantity and add an immutable movement |
| POST | `/inventory/reservations/:reservationId/fulfill` | Inventory write role | Reduce on-hand and reserved balance together during fulfillment |
| GET | `/products?search=` | Session, tenant scoped | Search Master SKU with its listings and stock pools |
| POST | `/products` | Owner/admin/manager session | Create Master SKU, zero balance and audit record |
| PATCH | `/products/:productId` | Owner/admin/manager session | Update product name or variant |
| PATCH | `/products/listings/:listingId/mapping` | Owner/admin/manager session | Map or unmap a listing to a Master SKU in the same tenant |
| GET | `/orders?status=&channel=` | Session, tenant scoped | Read stored order records and lines |
| GET | `/dashboard/summary` | Session, tenant scoped | Calculate stored order totals and status counts; canceled orders are excluded from GMV |
| GET | `/inbox/conversations` | Inbox role, tenant scoped | Read stored conversation threads and message history |
| GET | `/inbox/agents` | Owner/admin/manager/CS supervisor | List active inbox assignees |
| POST | `/inbox/conversations/:id/replies` | Inbox reply role, `Idempotency-Key` in body | Store an outbound draft with `LOCAL_ONLY`; never sends a provider message |
| PATCH | `/inbox/conversations/:id/status` | Inbox role | Update status and append audit event |
| PATCH | `/inbox/conversations/:id/assignee` | Owner/admin/manager/CS supervisor | Assign or unassign an active workspace member |
| GET/POST | `/users` | Owner/admin session | List/create members; responses never include password hashes |
| PATCH | `/users/:userId/active` | Owner/admin session | Activate/deactivate member with last-owner and self-deactivation protections |
| GET | `/audit/events?cursor=&limit=` | Owner/admin/manager/analyst/viewer, tenant scoped | Read recent audit events with actor information and bounded cursor pagination |
| GET | `/reports/orders.csv?from=&to=` | Owner/admin/manager/analyst/viewer, tenant scoped | Download stored orders as spreadsheet-safe CSV; maximum 10,000 rows |
| POST | `/integrations/mock/inbound-messages` | Authenticated session, non-production and `PROVIDER_MODE=mock` | Simulate one inbound event; replay is deduplicated and marked mock |

`Idempotency-Key` must contain 12–128 characters. Replaying the same key with the same product, pool, delta and reason returns the prior movement; reusing the key for a different request returns conflict. Stock changes that would make on-hand negative or available stock lower than reservations plus buffer are rejected.

The outbox event is only recorded in Postgres. A worker and provider write adapter are not implemented, so an adjustment does not synchronize marketplace stock. The mock inbound endpoint simulates a local event; it is not a public webhook and must not be exposed as one.

The inventory, audit, and report endpoints require a migrated, running Postgres database and a seeded owner. Local Postgres migrations, demo seeding, and the scripted API smoke check have been run successfully. This is development verification, not production security or load certification.
