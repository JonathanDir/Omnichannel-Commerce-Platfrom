# Initial architecture decision record

- Status: Accepted for the greenfield workspace; revisit if repository code is later supplied.
- Date: 2026-12-11
- Decision: Use a pnpm TypeScript workspace with Next.js web, NestJS API and worker, shared contracts/domain packages, PostgreSQL with Prisma migrations, Redis/BullMQ for background jobs, and Docker Compose for local infrastructure.
- Reason: This matches MasterContext's suggested greenfield stack and keeps UI, business API, and asynchronous provider work separated while preserving a modular-monolith domain model.
- Provider mode: All marketplace adapters start as explicit mock-only/unconfigured. Do not enable live reads/writes or chats until per-capability PoC gates are evidenced and approved.
- Realtime: Use Server-Sent Events for authenticated server-to-browser updates in the first slice; clients must reconnect and resync. Revisit if bidirectional transport is required.
- Auth: Use server-side sessions with secure HttpOnly cookies and role/resource checks; do not expose provider tokens to the browser.
- Consequences: Requires local Docker for PostgreSQL and Redis. Provider capability UI and mock adapters can be developed without provider secrets.
