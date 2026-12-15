# Current implementation slice

## What exists

- Responsive web shell based on the 57-screen reference set: compact operational sidebar, channel labels, summary metrics, order table, inventory snapshot, unified inbox and capability status cards. Orders, inbox, stock and team pages can use workspace-backed API data after login; the anonymous view is clearly demo data.
- NestJS API exposes health/capabilities, session/member management, Master SKU and listing mapping, stock read/adjustment/reservations/buffer, order read/summary, and inbox read/local-reply/status/assignment endpoints. It has no live marketplace adapter.
- PostgreSQL schema and migrations cover tenant, user/session, store/capability, product/listing, orders, logical stock pools/balances, immutable movement and reservation records, conversations/messages, audit events and outbox.
- Login by workspace/email/password, opaque random server-side sessions, hashed session tokens at rest, HttpOnly/SameSite cookie, logout, current-session endpoint, and explicit owner seeding are implemented. Password digests use Node's scrypt implementation.
- Session-guarded inventory read, stock adjustment, reservation, fulfillment/release, and buffer endpoints enforce tenant scope. Writes use serializable transactions, advisory locks, available-stock checks, append-only movements, audit events and outbox events. Role checks cover owner/admin/inventory staff; granular permissions remain.
- PostgreSQL and Redis local services are described in Docker Compose. Docker Desktop was not running during the initial environment check.

## Deliberate limits

- UI demo data is not a production data source and cannot be mixed with live provider results.
- Database-backed login and transactions have not been runtime-tested because PostgreSQL was unavailable. Rate limiting, password reset, invitations, and store-level access scoping are not implemented yet.
- Dashboard summary is aggregated from workspace orders after login; date-series and richer analytics remain.
- Queue/outbox processing, provider OAuth, webhook verification, order synchronization, shared stock allocation, reports/exports and audit UI are not implemented yet. Inbox persistence/local-only replies are available; sending to a marketplace is not.
- `ConnectionState` is a capability placeholder. It does not establish that an account, endpoint, permission, or provider response has been verified.
- A provider mock test cannot pass the PRD provider gates or be reported as a live integration.

## Next vertical slices

1. Apply and review the PostgreSQL migrations in a running local environment; exercise login, catalog, inbox and stock flows against the real database.
2. Complete store-level authorization, invitations, rate limiting and granular permission checks before expanding write access.
3. Add a durable outbox worker, shared stock allocation and reconciliation while retaining immutable inventory movements.
4. Complete order/inbox workflow UI, SLA, reports/exports, audit views and error handling.
5. Start provider PoCs only after reviewing current official docs, approved app/account access, capability evidence and owner approval. Keep live writes and chat sending disabled until their gates pass.
