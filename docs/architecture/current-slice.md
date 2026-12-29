# Current implementation slice

## What exists

- Responsive Next.js web shell with commerce, inventory, customer-service, integration and administration navigation.
- NestJS API exposes health/capabilities, session/member management, Master SKU and listing mapping, stock read/adjustment/reservations/buffer, order read/summary, and inbox read/local-reply/status/assignment endpoints. It has no live marketplace adapter.
- Prisma schema and PostgreSQL migrations cover tenant, user/session, store/capability, product/listing, orders, logical stock pools/balances, immutable movement/reservation, conversations/messages, audit events and outbox.
- Login uses workspace/email/password, opaque random server-side sessions, hashed session tokens at rest, HttpOnly/SameSite cookie, logout, current-session endpoint, and explicit owner seeding. Password digests use Node's scrypt implementation. Role-scoped navigation and API checks exist.
- Inventory writes use serializable transactions, advisory locks, available-stock checks, append-only movements, audit events and outbox events.
- Supabase-hosted PostgreSQL connection setup is documented in `docs/setup/supabase.md`; Prisma supports the existing PostgreSQL schema. The actual project URL/credentials are not configured or verified here.
- Docker Compose is retained as an optional legacy local stack. Redis is optional for the current development path.

## Deliberate limits

- Supabase Auth, browser Data API access, and RLS policies are **not implemented**. The current auth/session and authorization boundary remains the NestJS API.
- The Next.js frontend still calls `NEXT_PUBLIC_API_URL`. Vercel hosting of the web app alone does not host the NestJS API. A reachable API deployment and its secure database environment are required for deployed login/data flows.
- Database-backed login and transactions have not been runtime-tested against Supabase. Rate limiting, password reset, invitations and store-level membership scoping remain incomplete.
- UI demo data is not a production data source and cannot be mixed with live provider results.
- Queue/outbox processing, provider OAuth, webhook verification, order synchronization, shared stock allocation, reports/exports and audit views are incomplete. Inbox replies are local-only; sending to a marketplace is not available.
- `ConnectionState` is a capability placeholder. It does not establish that an account, endpoint, permission, or provider response has been verified.
- A provider mock cannot pass PRD provider gates or be reported as a live integration.

## Next steps

1. Create separate development/production Supabase projects, put the connection strings in the proper secret managers, and apply/review the existing migrations.
2. Deploy the NestJS API to a reachable HTTPS runtime and connect Vercel's `NEXT_PUBLIC_API_URL` to it; verify secure cookies and CORS for the deployed origins.
3. Decide whether to retain API-managed sessions or execute a separate Supabase Auth + RLS migration. Do not enable browser access to tables before RLS policies and tenant isolation are reviewed.
4. Complete store-level authorization, invitations, rate limiting, and granular permission checks before expanding write access.
5. Add a durable outbox worker, shared stock allocation and reconciliation while retaining immutable inventory movements.
6. Complete order/inbox workflow UI, SLA, reports/exports, audit views, error handling and responsive review.
7. Start provider PoCs only after current official docs, approved app/account access, capability evidence and owner approval are available. Keep live writes and chat sending disabled until the gates pass.
