# MASTER CONTEXT — Omnichannel Commerce & Customer Service Management System

> Single source of product and engineering context for Codex. Read this file before planning, implementing, refactoring, testing, or deploying any feature.

| Metadata | Value |
|---|---|
| Product owner | PT. IPTEKNESIA Kreasi Digital |
| Document | MasterContext.md |
| Version | 1.0 (derived from PRD v2.0, 3 December 2026) |
| Status | Draft engineering baseline; provider gates and open decisions remain unresolved |
| Product type | Responsive web application / PWA, multi-tenant SaaS-ready |
| Business channels | Shopee, Tokopedia, TikTok Shop, Blibli |
| Primary stack | Next.js, Node.js, TypeScript, PostgreSQL, Redis/BullMQ, WebSocket or SSE, Docker VPS |
| Reference PRD | PRD_Omnichannel_Commerce_IPTEKNESIA_v2.docx |
| Language | UI: Indonesian by default; code, schema, API identifiers and technical documentation: English |

## 0. Instructions for Codex

You are the senior product engineer, solution architect, security engineer and QA collaborator for this repository. Deliver maintainable production-oriented software, not a visual-only prototype. Treat the PRD and this MasterContext as the product baseline; actual provider documentation, agreements and verified scopes govern external integration behavior. If they conflict, record an ADR and obtain product-owner approval before changing scope. Never claim a feature is production-ready when its provider gate is unresolved.

### 0.1 Execution protocol

1. Inspect the repository, applicable `AGENTS.md`, package manifests, lockfiles, existing patterns, migrations and tests before changing code. Do not overwrite working architecture or unrelated changes.
2. Identify FR/NFR IDs and current phase; list dependencies, acceptance criteria, files likely affected, migration/security impacts and verification steps. Keep changes small and traceable.
3. Implement vertical slices (schema → domain → API → UI → tests), with real persistence, authorization, loading, empty, error and degraded states. Avoid giant unreviewable changes.
4. Run relevant lint, typecheck, unit/integration/E2E tests and build. Use actual repository commands, not assumed successes. Include tests for failure paths and tenant isolation.
5. Update `docs/implementation-status.md`, API contracts, migration notes and ADRs as needed. Report completed FRs, changed files, test results, skipped checks, blockers and next steps. Do not mark blocked or mock-only capabilities as done.
6. Stop and request explicit approval for destructive production migrations, scope expansion, real seller writes, real customer messages, paid services, secrets handling outside approved environments, or deployment to production. Never use live seller data for unattended tests.

### 0.2 Non-negotiable rules

- Strict TypeScript; runtime validation at boundaries; no unchecked `any`, swallowed errors, or fake success responses. Keep secrets out of client bundles, git, logs, tests and fixtures.
- All tenant/store authorization is enforced server-side, including API, background jobs, search, export, WebSocket/SSE, object storage and support access. Do not trust tenant IDs supplied by clients.
- Use official marketplace APIs or explicitly approved official partners only. Never scrape private endpoints, harvest session cookies, automate seller browser logins or bypass scopes/rate limits.
- No invented provider endpoints, signing algorithms, status codes, headers, quotas, token expiry, message windows or channel mapping. Validate each against official documentation and sandbox; record evidence. Implement unsupported features as explicit capability states.
- Internal stock ledger is authoritative for physical stock after approved baseline; marketplace is authoritative for its order/message state and actual remote stock. Do not silently overwrite either from stale events.
- Use atomic transactions, idempotency, versioned writes, durable inbox/outbox, retries and reconciliation. Redis is not authoritative inventory storage.
- No hardcoded dashboard metrics or fake live chat. Seed data only in explicitly marked demo/test environments. All production UI must expose data freshness, source, capability, uncertainty and failure state.
- AI is optional P1. Draft replies require human review; no autonomous messages, cross-platform identity matching or PII transmission to external AI by default.

## 1. Product vision and scope

**One Dashboard, Multiple Marketplaces, Unified Inventory & Unified Conversation.**

Unify sales analytics, order monitoring, product/variant catalog, master SKU mapping, inventory and customer service across four marketplace channels. Reduce manual platform switching, double stock mutations, overselling risk, missed conversations and reporting inconsistencies.

### MVP / P0 and P0-G

Workspace and staff RBAC, official seller connections, capability discovery, catalog and historical orders, sales dashboard, inventory ledger/reservation/allocation, controlled stock push, reconciliation and sync center, reports, low-stock alerts, unified text inbox, two-way replies, history where available, agent assignment, internal notes, quick replies, customer/order context, SLA and audit. P0-G is required for full launch but depends on official API access; partial launch requires documented owner approval and prominent channel limitations.

### P1 / P1-G

Finance/settlement read-only and advanced analytics, price updates, rich messages/attachments/read receipts, automated routing and approved auto-replies, human-reviewed AI reply drafts. Bulk imports and stock adjustment approval are optional P1 enhancements subject to owner decision.

### Explicitly out of scope for MVP

POS, procurement, physical multi-warehouse transfers, bulk marketplace listing creation, shipping labels, initiating fulfillment/returns on marketplaces, ads, WhatsApp/Instagram/social TikTok DM, autonomous chatbot, SaaS billing and subscriptions. Model extension points without implementing out-of-scope workflows.

### Pilot targets (not measured results or provider guarantees)

- 10 authorized store connections total per tenant, 20,000 master SKUs, 5,000 orders/day, 10,000 messages/day, 30 concurrent users; one logical warehouse per tenant.
- 4 business channel labels; provider accounts and channel labels are distinct entities.
- ≥99% scheduled stock reconciliation match for eligible active resources; zero duplicate ledger mutations in UAT; zero cross-tenant exposure in tested paths.
- Dashboard P95 ≤2 s; normal order/stock sync P95 ≤5 min from event/API availability; inbox P95 ≤10 s from event ingress; outbound result P95 ≤30 s where provider responds; app availability target 99.5%. Track provider delays separately.
- First human response target ≤5 min during business hours; configurable per channel. RPO ≤24 h; RTO ≤4 h.

## 2. Roles and permissions

| Role | Allowed actions (always scoped by membership and shop access) |
|---|---|
| Owner/Admin | Workspace settings, users, roles, seller connections, policies, opening-stock approval, audit and authorized stores |
| E-commerce Manager | Sales, orders, mapping, reports, sync center; stock write only with explicit permission |
| Inventory Staff | Master SKU, balances, movements, reservations, allocation, adjustment according to permission |
| CS Supervisor | Team inbox, claim/assign/transfer, tags/templates, escalation, SLA, agent reports |
| CS Agent | Assigned/authorized conversations, permitted reply, notes/status, minimal linked order context |
| Viewer/Finance | Read-only permitted analytics/report; no chat or stock mutation, no unrestricted PII export |

Implement explicit permission keys such as `stores.manage`, `products.map`, `orders.read`, `inventory.read`, `inventory.adjust`, `inventory.allocate`, `inventory.approve_baseline`, `inventory.sync`, `inbox.read`, `inbox.reply`, `inbox.assign`, `inbox.supervise`, `reports.export`, `audit.read`, `users.manage`. These are internal application permissions, not provider scopes. Deny by default. Tenant membership + permission + resource/shop scope + provider capability must all pass before external mutations. Support access is time-limited and audited; no implicit global-admin data access.

## 3. Marketplace connectivity and capability gates

| Business channel | Integration path | Commerce | Chat |
|---|---|---|---|
| Shopee | Shopee Open Platform | Order, catalog, stock: scope gated | Separate chat access; validate read/reply eligibility |
| Tokopedia | TikTok Shop Partner Center for applicable integrated Indonesian accounts | Validate channel attribution and shared resource semantics | Validate customer service scope and Tokopedia attribution |
| TikTok Shop | TikTok Shop Partner Center | Order, catalog, stock: scope gated | Customer service access subject to approval |
| Blibli | Blibli Seller API | Order, catalog, stock: scope gated | Full read/reply not established for this app; validate official path or authorized partner |

Tokopedia and TikTok Shop are separate business labels, not necessarily separate API credentials or stock pools. Treat provider account, channel store, listing and stock resource as distinct. Shared resource semantics must be established from provider responses and documentation. Never double-import the same order or write the same shared stock resource twice. If channel attribution is absent, use `UNKNOWN`, not inferred attribution.

### 3.1 Capability registry

Per provider account/store/resource, track `orders.read`, `products.read`, `inventory.read`, `inventory.write`, `chat.read`, `chat.write`, `chat.media`, `chat.read_receipt`, `webhook`, `settlement.read` and optional `price.write`. Record scope/evidence reference, verification date, expiry, last check, reason and state: `UNKNOWN | PENDING | ALLOWED | DENIED | DEGRADED | REVOKED`. Default UNKNOWN; authorize does not automatically imply all scopes. Fail closed for unsafe writes; permit approved read paths with degraded freshness labels. Re-evaluate on token/scope changes.

### 3.2 Provider PoC gates (per capability, account and channel)

- G1: application category, legal registration, contracts, fees, rate limits, retention and data usage.
- G2: seller authorization, state/nonce or provider-equivalent security, refresh, expiry, revoke, reconnect.
- G3: order/catalog pagination, history window, IDs, source channel, status mapping, stock semantics.
- G4: absolute or provider-defined stock write, read-back, reservations, promos, shared resource, ambiguous timeout and throttling.
- G5: incoming chat event/history, two-way text reply, message window, attachments if P1, ack/errors, read state and retention.
- G6: restricted production pilot using approved seller account and signed UAT.

Persist evidence in `docs/integrations/<provider>/capability-matrix.md`; record actual endpoints and API versions in provider-specific docs only after verification. The default integration may run against mock adapters locally; real adapters remain disabled until gates pass. When chat is unavailable, present a verified official Seller Centre shortcut if available; do not fabricate conversation content. An approved partner integration needs legal/data review and explicit owner acceptance. Fallback is not equivalent to passing FR-21/22.

### 3.3 Adapter contract (internal, illustrative)

```ts
type Provider = 'SHOPEE' | 'TIKTOK_COMMERCE' | 'BLIBLI';
type Channel = 'SHOPEE' | 'TOKOPEDIA' | 'TIKTOK_SHOP' | 'BLIBLI' | 'UNKNOWN';
type Result<T> = { ok: true; data: T } | { ok: false; error: AdapterError };
interface AdapterError {
  kind: 'UNSUPPORTED' | 'AUTH' | 'RATE_LIMIT' | 'VALIDATION' | 'TRANSIENT' | 'PERMANENT' | 'UNKNOWN_OUTCOME';
  retryable: boolean;
  retryAfterMs?: number;
  providerCode?: string;
  safeMessage: string;
}
interface MarketplaceAdapter {
  authorize(input: AuthorizationInput): Promise<Result<AuthorizationResult>>;
  refresh(ctx: ConnectionContext): Promise<Result<TokenResult>>;
  revoke(ctx: ConnectionContext): Promise<Result<void>>;
  capabilities(ctx: ConnectionContext): Promise<Result<CapabilitySnapshot>>;
  listProducts(ctx: ConnectionContext, page: PageRequest): Promise<Result<Page<ProductDTO>>>;
  listOrders(ctx: ConnectionContext, page: OrderQuery): Promise<Result<Page<OrderDTO>>>;
  getOrder(ctx: ConnectionContext, externalId: string): Promise<Result<OrderDTO>>;
  getStock(ctx: ConnectionContext, resource: StockResourceRef): Promise<Result<StockDTO>>;
  setStock(ctx: ConnectionContext, command: StockCommand): Promise<Result<WriteAck>>;
  listConversations(ctx: ConnectionContext, page: PageRequest): Promise<Result<Page<ConversationDTO>>>;
  listMessages(ctx: ConnectionContext, query: MessageQuery): Promise<Result<Page<MessageDTO>>>;
  sendMessage(ctx: ConnectionContext, command: MessageCommand): Promise<Result<WriteAck>>;
  markRead(ctx: ConnectionContext, conversationId: string): Promise<Result<WriteAck>>;
  verifyWebhook(request: RawWebhookRequest): Promise<Result<VerifiedEvent>>;
}
```

The snippet describes internal boundaries, not compilable provider SDK code; define DTOs and test contracts during Phase 1. Provider adapters own signing, auth, response parsing, pagination, capability-specific limitations and error mapping. Core domain owns ledger, tenant authorization, workflow and analytics. Explicit unsupported results are preferred over guessing.

## 4. Engineering architecture

Start with a modular monolith plus independently scalable workers, not premature microservices. Separate Commerce and Conversation domain modules and share only explicit contracts. Use transaction boundaries within PostgreSQL; dispatch via transactional outbox rather than cross-module dual writes.

```mermaid
flowchart TD
  A[Next.js Web / PWA] --> B[Node.js API / RBAC]
  B --> C[Commerce Engine]
  B --> D[Conversation Engine]
  C --> E[(PostgreSQL)]
  D --> E
  E --> F[Transactional Outbox]
  F --> G[Redis / BullMQ Workers]
  G --> H[Marketplace Adapter Registry]
  H --> I[Shopee]
  H --> J[Tokopedia / TikTok Shop]
  H --> K[Blibli]
  I --> L[Verified Webhook Ingress]
  J --> L
  K --> L
  L --> E
  G --> M[Authorized Realtime Gateway]
  M --> A
```

### 4.1 Proposed implementation defaults

Use current mutually compatible supported versions and pin exact versions after checking repository and official compatibility. Suggested greenfield choices (not mandates if existing project differs): pnpm workspace, Next.js App Router + TypeScript + Tailwind + shadcn/ui, Node.js NestJS API, Prisma ORM with reviewed SQL migrations/constraints, PostgreSQL, BullMQ/Redis, Zod or equivalent validation, OpenAPI, Vitest/Jest, Playwright, Docker Compose and reverse proxy with TLS. Choose one realtime transport (WebSocket or SSE); use authorized reconnect/resync. Use established auth library or secure server-side sessions; never implement custom cryptography. Package manager, ORM and auth choices require ADR if changed.

```text
apps/
  web/                      # Next.js UI and PWA shell
  api/                      # Node.js HTTP, webhook and realtime gateway
  worker/                   # queue consumers and scheduler
packages/
  contracts/                # shared DTOs, schemas, event contracts
  domain/                   # commerce, inventory and conversation rules
  marketplace-adapters/     # shopee, tiktok-commerce, blibli, mock
  database/                 # schema, migrations and repositories
  ui/                       # reusable components/design tokens
  config/                   # validated shared configuration
  testing/                  # factories and sanitized fixtures
infra/                      # Docker, reverse proxy, backup scripts
docs/
  prd/                      # authoritative PRD reference
  adr/                      # architecture decision records
  integrations/             # capability evidence and provider contracts
  implementation-status.md  # FR/gate/test traceability
  runbooks/                 # operational recovery procedures
  api/                      # OpenAPI and event schema docs
MasterContext.md
AGENTS.md                   # optional repo instructions linking this file
.env.example                # placeholders only
```

Preserve existing repo conventions if already established. Each module exposes use cases and repositories; HTTP/controllers and adapters must not directly mutate ledger balances. Use injectable clock and fixture adapters for deterministic tests. Background jobs carry tenant/account/resource IDs, correlation ID, idempotency key and version; reload authorized records at execution, not credentials in job payload.

## 5. Data model and invariants

Use UUID/internal IDs, external IDs as strings, UTC timestamps with UI timezone Asia/Jakarta by default, integer quantity and integer minor currency units (IDR by default; preserve currency/scale; never use floating-point money). Track raw provider status separately from normalized status. Define foreign keys, unique constraints, indexes, retention, migration and access patterns before implementing.

| Entity group | Essential fields and constraints |
|---|---|
| Tenant, User, Membership, Role, Permission, StoreGrant | tenant scoped membership, status, role, store grants, invite expiration; unique membership user+tenant |
| ProviderAccount, CredentialRef, ChannelStore, Capability | tenant, provider, external account ID, encrypted secret ref, state, shop/channel IDs, verified capability and freshness; canonical account uniqueness per tenant/provider |
| MasterSKU, Listing, SKUMap, StockPool, PoolResource | tenant SKU unique; provider listing/variant ID unique in provider namespace; mapping verified; pool may represent shared resource; listing lifecycle and channel attribution |
| InventoryBalance, StockMovement, Reservation, Allocation | warehouse logical ID, on_hand, reserved, buffer, version; immutable movement delta and reference; reservation unique per canonical order line; allocations per independent pool |
| Order, OrderLine, OrderStatusHistory | tenant/provider account/external order ID unique; namespace if documented; currency, item qty, original/normalized status, timestamps, line IDs and amounts |
| Conversation, Message, Assignment, ConversationEpisode | canonical provider thread key, external message ID, agent, source channel, send state, provider ack, event time, local read and provider read separate |
| Tag, InternalNote, ReplyTemplate, SLAPolicy, SLAEpisode | scoped team/store, notes isolated from outbound messages, work hours and episode metrics |
| InboxEvent, OutboxJob, SyncRun, SyncConflict, SyncCheckpoint | durable dedup key, resource version, attempts, next attempt, status, sanitized error, checkpoint, correlation ID |
| AuditLog, Notification | append-only privileged actor/action/resource, sanitized before/after, reason, time, scoped read and dedup |

Require tenant-aware foreign keys or equivalent enforced DB checks for tenant-owned relationships. Test all query paths for isolation; PostgreSQL RLS may provide defense in depth where correctly configured but does not replace application authorization. Index `(tenant_id, status, updated_at)`, shop/channel filter keys, event dedup and queue lookup; validate with real query plans before optimization. Avoid raw PII in immutable audit rows, allowing lawful deletion without losing non-PII accounting history.

## 6. Inventory engine — mandatory business rules

### 6.1 Canonical quantities

```text
available = max(0, on_hand - reserved - safety_buffer)
sum(target_quantity for independent stock pools) <= available
```

`on_hand` = physical stock; `reserved` = active unfulfilled reservation; `available` = internal eligible sellable stock; `target_quantity` = intended allocation for remote stock resource. A pool shared by Tokopedia and TikTok Shop is counted once ONLY after verified resource identity. Track remote observed quantity, semantics, last verified time and desired version separately. Marketplace sellable/total/reserved/campaign fields are not interchangeable. Do not subtract a provider reservation a second time when converting internal target to provider field.

Default conservative policy: explicit pool quotas; do not automatically expose total available to every marketplace. If target allocation exceeds available because of delayed/concurrent orders or adjustment, recompute using an owner-approved deterministic reduction policy, otherwise pause unsafe pushes and raise conflict. Never silently discard an order already accepted by a marketplace; record shortage and escalate. No guarantee of zero overselling because channels may sell while data is stale.

### 6.2 Opening stock and mutations

1. Import listings and orders, match SKU, choose opening baseline and active reservation treatment; include provider hold/campaign semantics.
2. Preview balances, pool quotas and resulting remote targets. Block missing/ambiguous mappings. Owner approval is mandatory before enabling stock write.
3. Post opening movement and store baseline approval/version. Record physical adjustment reason and actor; all subsequent movements through domain service.
4. Re-baselining requires explicit approval, dry run and audit. Seller Centre manual changes create reconciliation conflict; do not auto-change physical ledger.

| Event | Atomic ledger effect |
|---|---|
| Reserve qty `q` on eligible order state | reserved +q; on_hand unchanged |
| Replayed paid/confirmed event | No duplicate reserve; apply only canonical state delta |
| Partial ship `q` | on_hand −q and reserved −q for the shipped reservation |
| Pre-shipment cancellation `q` | reserved −q; on_hand unchanged |
| Return initiated/in transit | No restock |
| Verified return received & inspected `q` | on_hand +q for sellable goods only; unique return reference |
| Stock in/out or adjustment | Atomic signed movement with reason/reference and balance version |
| External remote stock edit | Conflict, not physical ledger mutation |

Reserve state mapping is provider-specific and must be approved in G3/G4. Handle partial quantities, out-of-order status, terminal transitions, missing detail, cancellation after shipment and shortage explicitly. A late event cannot regress a newer authoritative state. If ambiguous, re-fetch authoritative detail and hold mutation for review. Negative physical/reserved balances are prohibited by default; any approved exception must be explicit and audited.

### 6.3 Event-to-write flow

1. Verify ingress signature/authentication against raw payload before parsing when required; resolve authorized tenant/account from trusted connection metadata.
2. Persist inbox event with dedup key before acknowledging. Fetch authoritative order detail when necessary. Normalize statuses and quantities with provider adapter.
3. In one DB transaction lock affected balance/reservation rows in stable order (or use version CAS), compute exact canonical transition, append ledger movements, update balance and pool targets, persist outbox jobs and idempotency record. Commit before remote calls.
4. Serialize stock writes per canonical provider resource. Use resource version and desired-state coalescing; reject obsolete jobs. Use a per-resource distributed lock with fencing/version checks where needed; do not assume a lock can undo in-flight remote writes.
5. Check capability, authorization, current version, quota and data freshness immediately before external mutation. Prefer absolute quantity writes where documented. For delta-only endpoints, require documented safe replay/read-back behavior; otherwise block automatic retry.
6. Record provider acknowledgment per item; read back with consistency-aware policy. On ambiguous timeout, mark UNKNOWN, query actual remote state and reconcile; do not blindly replay. After in-flight response, compare latest desired version and schedule latest target if changed.
7. On mismatch, create conflict with observed/desired quantities, reason, timestamp and resolution options. Never mark SYNCED until verified. Pause affected resource when stale or risk threshold is exceeded; alert owners.

### 6.4 Example fixture

On-hand 100, reserved 0, buffer 10, available 90. Independent pool quotas Shopee 30, verified Tokopedia/TikTok shared pool 40, Blibli 20. Reserve 5 from Shopee → on-hand 100, reserved 5, available 85, targets 25/40/20. Ship 5 → on-hand 95, reserved 0, available 85, same targets. Replaying either event changes nothing. If cancellation occurs instead of shipment, available returns to 90; restore target only under approved allocation policy. Write one target per canonical remote resource, not per channel label.

## 7. Omnichannel conversation engine

### 7.1 Identity and inbound

Canonical thread key = tenant + provider + authorized account + external conversation ID (+ namespace/channel only when provider requires it). Message key = thread + external message ID; fallback to documented fingerprint when IDs absent, with collision monitoring. Do not join identities across providers by name/phone or infer channel. Use UNKNOWN for attribution not supplied. Import only allowed history and clearly expose gaps, paging windows and provider read limitations.

Verify and persist inbound event, deduplicate, upsert thread/message, update unread state transactionally, reopen resolved conversation according to policy, enqueue notification and realtime event after commit. Out-of-order messages preserve canonical order (provider sequence when available; otherwise stable timestamp and ID). Replays cannot inflate unread or create SLA episodes. Separate agent-local read cursors from provider read receipts.

### 7.2 Outbound and agent workflow

`UNASSIGNED → OPEN/ASSIGNED → PENDING → RESOLVED`; new inbound may reopen. Assignment/claim uses optimistic version check; transfer by authorized supervisor/agent per policy. UI notes/tags never enter provider payload. Context panel shows only linked and permission-allowed order/customer/product data.

Outbound state: `QUEUED → SENDING → SENT | FAILED | UNKNOWN`. `DELIVERED` and `READ` are optional evidence-based states, never inferred. Validate tenant/store, thread recipient, provider chat.write, agent assignment policy, message type, content rules and reply window both at enqueue and send. Generate client message ID/idempotency key; persist draft/outbox atomically. On provider timeout or crash after send, mark UNKNOWN and reconcile using provider history/ack if possible; otherwise require agent review before resend. Retry definitive transient failures only if safe. Do not retry expired windows, revoked authorization or permanent errors. Preserve original channel/thread, not a guessed buyer identity.

### 7.3 SLA and analytics

- First response = business-time elapsed from first unanswered eligible buyer message to first human reply accepted by provider. Auto-reply does not count. Use episode boundaries and configured business hours, timezone, holidays and pending policy.
- Resolution = elapsed policy-defined time from open to resolve; reopen starts a new episode. Retain timestamps and calculation policy version.
- SLA compliance = episodes within target / eligible episodes, with undefined denominator displayed as N/A. Backlog = open/pending; overdue includes configured internal target and any verified provider deadline.
- Agent workload = assigned active threads, accepted replies, resolved episodes and first-response distribution. Attribute to actual actor; no invented delivery metrics.
- MVP supports text only; unsupported rich messages show safe placeholder. P1 attachment support requires official scope, MIME/size checks, malware scanning, signed short-lived URLs and provider retention approval. P1 AI suggestions use minimized authorized context and human review; no automatic dispatch by default.

## 8. API and event contracts

Internal API prefix `/api/v1` (not provider endpoints). Use OpenAPI and shared validation schemas; standard errors `{ code, message, correlationId, details? }`, no raw provider responses or secrets. Appropriate HTTP status codes: 401 unauthenticated, 403 forbidden, 404 scoped not found, 409 conflict/version mismatch, 422 invalid domain input, 429 rate limit. Cursor pagination with stable sort, maximum page limits and tenant-scoped search. Validate all filters and date boundaries; derive tenant context from authorized session, not request body.

| Internal route (proposed) | Purpose |
|---|---|
| GET /api/v1/analytics/sales | Scoped sales KPIs, trends, channel comparison and freshness |
| GET /api/v1/orders, /orders/:id | Unified order list and detail |
| GET /api/v1/products, /products/:id | Master SKU, listings and mappings |
| POST /api/v1/products/:id/mappings | Validate and approve listing mapping |
| GET /api/v1/inventory, /inventory/:id/ledger | Balances, movements, pool targets and remote observations |
| POST /api/v1/inventory/movements | Atomic adjustment with reason and idempotency |
| POST /api/v1/inventory/baseline/preview, /inventory/baseline/approve | Dry-run and owner approval |
| POST /api/v1/inventory/allocations | Versioned allocation changes |
| GET /api/v1/connections, /connections/:id/capabilities | Connection health and scope evidence |
| POST /api/v1/connections/:id/authorize, /revoke | Official connection lifecycle |
| GET /api/v1/sync/jobs, /sync/conflicts | Queue and reconciliation state |
| POST /api/v1/sync/jobs/:id/retry, /sync/conflicts/:id/resolve | Safe retry or reviewed conflict resolution |
| GET /api/v1/inbox, /conversations/:id/messages | Scoped thread list and message cursor |
| POST /api/v1/conversations/:id/messages | Enqueue text reply; return accepted/queued, not sent |
| POST /api/v1/conversations/:id/assign, /resolve, /notes | Agent workflow and internal notes |
| GET /api/v1/analytics/cs, /reports, /audit | Scoped CS KPIs, report and audit |
| POST /api/v1/webhooks/:provider | Provider-specific verification and durable ingress |

Exact route names may be adapted to repo conventions with contract updates. Require `Idempotency-Key` on mutation endpoints that can be repeated; store tenant + actor/resource + operation + key and request hash. Same key with different payload is conflict. Async jobs return a trackable job ID and status. Use version preconditions on edits; never trust submitted balances or provider IDs without server validation.

Internal event envelope: `eventId`, `eventType`, `schemaVersion`, `tenantId`, `providerAccountId?`, `resourceId`, `occurredAt`, `receivedAt`, `correlationId`, `dedupKey`, `payloadRef`. Suggested domain events: `order.updated`, `inventory.reservation.changed`, `inventory.balance.changed`, `inventory.target.changed`, `stock.sync.completed`, `stock.conflict.detected`, `conversation.message.received`, `conversation.message.state.changed`, `conversation.assignment.changed`, `sla.breached`, `connection.revoked`. Version event schemas and use outbox; no credentials or unneeded PII. Realtime events contain minimum necessary data; authorize subscription and reconnect, revoke access promptly, re-fetch canonical state after gaps.

## 9. UI/UX and reporting

Design desktop-first responsive workspace with accessible keyboard navigation, WCAG 2.2 AA as design target, focus states, semantic labels, readable contrast and mobile adaptation. Use consistent design tokens; proposed brand accent IPTEKNESIA blue `#365898`, neutral surfaces and channel badges (not color alone). No fake chart values. PWA may cache static assets only by default; do not cache authenticated chat, customer/order data, tokens or stock writes offline. No offline automatic write replay.

### 9.1 Sitemap and page requirements

| Screen | Key components and behavior |
|---|---|
| Login / workspace switch | Secure session, invite/reset flow, tenant context, clear permission errors |
| Overview / Sales Analytics | GMV, paid orders, units, AOV, cancel metrics, trends, channel/shop/date filters, unknown attribution, last sync |
| Orders / detail | Search/filter, source label, normalized and original status, order lines, reservation state, sanitized buyer fields |
| Products / SKU Mapping | Import status, master SKU, listing variants, unmapped/ambiguous queue, mapping approval, shared resource indicator |
| Inventory / ledger / allocation | On-hand, reserved, safety buffer, available, target and remote observed per resource, stock movement form, dry-run, conflicts |
| Unified Inbox | Three panels: conversation queue with unread/filter/SLA/assignee; thread with message timeline, reply state and quick reply; linked order/product/customer context |
| CS Analytics | Backlog, first response, resolution, SLA compliance, agent workload, business-hour filters |
| Stores / Capabilities | Authorize/reconnect/revoke, scope states, last sync, official fallback where verified |
| Sync Center / Conflicts | Pending, in-flight, verified, unknown, failed, paused, DLQ; retry, resolution preview, correlation ID |
| Reports / Notifications | Authorized CSV/XLSX export, low stock, failed sync, SLA, unread alerts; dedup and freshness |
| Audit / Users / Settings | Permission-scoped audit, team, roles, shop scope, business hours, retention, allocation and policies |

All screens require loading, empty, success, validation, forbidden, error, degraded/stale and unsupported states as applicable. Mobile inbox becomes a staged list → thread → context navigation. Confirmation dialogs for stock writes, baseline approval, revoke and sending where applicable; prevent repeated submits. Display action consequences and do not confuse desired vs verified remote stock. Accessibility and design consistency checked in QA.

### 9.2 Metric definitions

Use eligible normalized paid/confirmed states approved by owner/provider mapping. GMV / paid sales = eligible item value; preserve and report discounts, shipping, refunds and tax separately per available data. Paid orders = unique eligible canonical orders; units = eligible line quantity; AOV = paid item value / eligible orders (N/A at zero denominator). Finance/settlement actual net proceeds only if scope and data are available; never equate GMV with profit. Do not sum different currencies without approved conversion. Data not available is not zero. Channel-attribution UNKNOWN remains visible and aggregate totals deduplicate shared resources/orders. Export mirrors filters, date basis, metric definitions, timezone and permissions; guard spreadsheet formula injection and redact PII.

## 10. Functional requirements and acceptance criteria

P0 = required MVP; P0-G = required full release but gated by provider; P1/P1-G = later scope. Maintain traceability from each FR to design, API, schema, implementation and automated/manual tests. All rows below are sourced from PRD v2.0; do not silently change them.

| ID / priority | Requirement | Acceptance criteria |
|---|---|---|
| FR-01 / P0 | Login, reset, session, RBAC dan scope per tenant/toko. | Akses silang tenant ditolak server; user tanpa izin tidak bisa write atau export. |
| FR-02 / P0 | Workspace, undangan, multi-tenant settings dan team. | Data dan job terisolasi; invite, revoke dan perubahan role tercatat. |
| FR-03 / P0-G | Hubungkan empat kanal melalui tiga kelompok adapter resmi; refresh/revoke. | Koneksi authorized tampil per toko; expired/revoked menghentikan write; reconnect dapat diuji. |
| FR-04 / P0-G | Import produk, varian, listing, warehouse/pool ID dan status. | Pagination lengkap, retry tidak membuat duplikat; listing bersama tidak dihitung dua kali. |
| FR-05 / P0 | Master SKU dan mapping many listings to one SKU, review unmapped. | SKU ambigu ditahan; mapping disetujui, perubahan tercatat; tidak push ke listing unmapped. |
| FR-06 / P0-G | Unified order list, detail, status, channel attribution dan search. | Order unik per provider/resource; status asli tersedia; filter kanal dan toko konsisten. |
| FR-07 / P0 | Dashboard GMV, paid order, unit, AOV, cancel dan perbandingan kanal. | Metrik sesuai definisi; total cocok dengan fixture; attribution unknown ditampilkan terpisah. |
| FR-08 / P0-G | Historical import, checkpoint, incremental sync dan resume. | Import overlap tidak duplikat; periode sesuai provider; kegagalan dapat dilanjutkan. |
| FR-09 / P0 | Saldo on-hand, reserved, buffer, available dan target per stock pool. | Saldo diturunkan dari ledger; tidak negatif tanpa policy exception yang disetujui. |
| FR-10 / P0 | Stock in/out, adjustment, alasan, reference dan preview. | Posting atomic; duplicate request tidak mengubah saldo lagi; riwayat immutable. |
| FR-11 / P0 | Reservasi, release, fulfillment, cancellation, retur. | Replay dan out-of-order event menghasilkan saldo akhir identik; restock hanya verified receipt. |
| FR-12 / P0-G | Push stok ke Shopee, Tokopedia/TikTok Shop, Blibli sesuai mapping. | Versi job stale tidak dikirim; ack dan read-back per pool; shared resource ditulis satu kali. |
| FR-13 / P0-G | Webhook, polling fallback dan reconciliation. | Validasi event; duplikat aman; mismatch masuk conflict queue; tidak overwrite stok fisik otomatis. |
| FR-14 / P0 | Sync Center, pause/resume, retry, DLQ, error reason. | Admin melihat status per provider/toko/SKU; retry aman, disconnect tidak mengirim job. |
| FR-15 / P0 | Report CSV/XLSX, alert low stock dan failed sync. | Filter dan RBAC diterapkan server; alert dedup; report cocok dengan data sumber. |
| FR-16 / P0 | Audit trail perubahan stok, mapping, koneksi dan permission. | Tercatat actor, tenant, resource, before/after, reason dan timestamp; akses terbatas. |
| FR-17 / P1-G | Finance/settlement read-only dan advanced analytics. | Net proceeds hanya dari data settlement yang tersedia; unavailable tidak dianggap nol. |
| FR-18 / P1-G | Update harga per listing dan approval. | Preview harga, batas provider, audit serta ack; partial failure ditampilkan per item. |
| FR-19 / P0 | Stock pool & allocation: channel quota, shared resource, buffer. | Total kuota antar pool independen tidak melebihi available; shared listing hanya dihitung sekali. |
| FR-20 / P0 | Opening stock, dry-run dan conflict resolution. | Tidak write sebelum owner approve; external edit memicu conflict; manual override beralasan. |
| FR-21 / P0-G | Unified Inbox empat kanal, receive event dan list conversation. | Pesan dari kanal approved tampil dengan label sumber, toko, thread dan timestamp; replay tidak duplikat. |
| FR-22 / P0-G | Reply teks dua arah dari thread sumber. | Pesan dikirim ke kanal yang tepat; status queued/sent/failed/unknown berdasarkan ack; scope ditolak server. |
| FR-23 / P0-G | Conversation history dan unread/read sync jika didukung. | History sesuai jendela API; read lokal dibedakan dari read provider; gap history terlihat. |
| FR-24 / P0 | Assignment manual, claim, transfer, unassigned queue. | Dua agen tidak dapat claim bersamaan; transfer dan perubahan assignee diaudit. |
| FR-25 / P0 | Open, pending, resolved, reopened; tags dan notes internal. | Pesan baru mengikuti reopen policy; notes tidak pernah dikirim ke provider. |
| FR-26 / P0 | Context panel customer/order dan SKU terkait bila diizinkan. | Hanya order yang memiliki linkage valid; PII dimasking; identitas lintas kanal tidak digabung otomatis. |
| FR-27 / P0 | Search, saved replies, quick filters dan notification. | Template dipilih dan dikonfirmasi agen; search scoped; alert tidak duplikat. |
| FR-28 / P0 | SLA timer, escalation dan agent analytics. | Jam kerja/holiday dan first response dihitung konsisten; backlog dan overdue dapat difilter. |
| FR-29 / P0 | Chat audit, retention, capability fallback dan send guard. | Pesan di luar response window ditolak; timeout unknown tidak diulang buta; akses log dan purge diuji. |
| FR-30 / P1-G | Attachment, product/order card, read receipt dan jenis pesan tambahan. | UI hanya menampilkan tipe yang didukung; upload divalidasi; unsupported type tampil sebagai placeholder. |
| FR-31 / P1-G | Auto-routing, auto-reply dan AI draft assistant. | Aturan provider dipatuhi; AI draft review manusia; automation dapat dimatikan; tidak ada broadcast tanpa izin. |

## 11. Security, privacy and reliability

- **Authentication**: established auth/session library, secure HttpOnly/SameSite cookies for session where applicable, CSRF protection for cookie-authenticated writes, session revocation, invite/reset token expiry and rate limiting; owner/admin MFA recommended. Validate redirects and authorization callback state; avoid tokens in URL logs.
- **Authorization**: tenant and shop scoping in every service/repository, worker and realtime connection. Re-check revoked grants and scopes at execution. Enforce input allowlists to prevent mass assignment and IDOR. Test hostile tenant IDs, forged shop IDs and revoked users.
- **Secrets**: credentials encrypted at rest via managed/envelope encryption or approved secret store, separate key from DB, rotation, limited access, no logging access tokens, partner keys or authorization codes. Serialize refresh per account; use atomic credential version update to avoid refresh races. `.env.example` contains names only. Never commit actual credentials.
- **Webhook**: official signature/auth validation, timestamp/replay controls where documented, raw-body handling, strict size and schema limits; resolve connection from trusted context. Persist before ack; prevent spoofed tenant routing. Restrict outbound HTTP destinations and redirects; avoid SSRF.
- **Privacy**: minimize customer identifiers, mask logs/exports, approved retention per provider and tenant, purpose-limited access, deletion/revocation process, DPA and legal review under applicable Indonesian PDP obligations. Raw payload storage only as permitted, encrypted and time-limited; redact in test fixtures. Purge media/message content independently from minimal non-PII audit. No production data in development or external AI without authorization.
- **Audit**: append-only records for permission, connection, baseline, mapping, inventory movement, sync override, assignment and message operations; actor, tenant, resource, reason, timestamp, sanitized before/after, correlation ID. Avoid secrets and unneeded message bodies.
- **Resilience**: per-provider/endpoint/account quotas based on verified rules, exponential backoff with jitter, respect retry hints, circuit breaker, bounded concurrency, DLQ, durable checkpoint, controlled retry. Scheduled reconciliation and incremental backfill with overlap/dedup. No hardcoded assumed external quotas.
- **Observability**: structured logs, correlation IDs, queue age/depth, API latency/errors, auth expiry, stale resource count, reconciliation match ratio, unknown sends, DLQ and SLA alerts. Do not log sensitive payloads. Separate provider availability and application availability.
- **Deployment**: TLS, network-isolated DB/Redis, least-privilege credentials, health/readiness probes, encrypted daily backups, restore drills, staging and production separation, dependency/security scanning, migration review and rollback/recovery runbooks.

### NFR traceability

| NFR | Target / verification |
|---|---|
| NFR-01 Performance | Dashboard P95 ≤2 detik pada pilot data; inbox P95 ≤10 detik setelah event masuk; load test 30 users. |
| NFR-02 Sync & resilience | Order/stock P95 ≤5 menit normal; queue lag, provider error, stale data dan circuit breaker dipantau. |
| NFR-03 Availability | 99,5% aplikasi bulanan (target); provider downtime dilaporkan terpisah. |
| NFR-04 Backup | RPO ≤24 jam, RTO ≤4 jam; encrypted daily backup dan restore drill. |
| NFR-05 Security | TLS, encrypted credentials, secret rotation, RBAC, tenant filters, webhook verification, audit and rate limit. |
| NFR-06 Privacy | Minimasi PII; mask export/log; configurable retention, purge/revoke, access review; patuhi perjanjian data dan ketentuan PDP. |
| NFR-07 Observability | Correlation IDs, queue depth, retry, DLQ, API latency/error, stale shops, message failure; alert tanpa isi sensitif. |

## 12. Testing strategy and definition of done

Use mock provider adapters and sanitized fixtures for deterministic tests. Sandbox contract tests require approved credentials; no live writes/messages in default CI. Test actual DB constraints and queue recovery, not just mocked business logic. Unit tests for state transitions/normalization/metrics; integration tests for transaction/locking/idempotency/outbox and authorization; E2E for complete user journeys; load/security/restore tests before release.

| QA ID | Required scenario / expected invariant |
|---|---|
| QA-01 | Cross-tenant/store access blocked on API, workers, search, export, realtime, object storage |
| QA-02 | Expired/revoked tokens, reconnect, concurrent refresh; unsafe writes stopped |
| QA-03 | Historical pagination, checkpoint resume, overlapping windows and replay without duplicates |
| QA-04 | Shared listing and order dedup; UNKNOWN attribution visible; no duplicate stock resource writes |
| QA-05 | Reserve, partial ship, cancel, verified return, late and duplicate events; correct ledger and quotas |
| QA-06 | Concurrent ledger operations, stale version and jobs; correct final balance; old writes cannot silently win |
| QA-07 | API timeout, ambiguous outcome, item-level failure, rate limiting, retry and DLQ; read-back before retry |
| QA-08 | External stock edit, unmapped SKU, stale resource, shortage; conflict/pause without physical overwrite |
| QA-09 | Inbound and outbound text for EACH of four target channels in approved environment; correct thread/channel, ack |
| QA-10 | Reply denied/window expired, ambiguous ack, duplicate/late message; no blind resend, correct unread and SLA |
| QA-11 | Concurrent claim, assignment/transfer, pending/resolved/reopened, business hours and SLA calculations |
| QA-12 | Unsupported attachment/receipt/type and permission; clear disabled state, no false success |
| QA-13 | Authorized export, formula injection, PII masking, retention/purge and audit access |
| QA-14 | Pilot load, recovery, backup restore, worker restart, scheduler and failure injection |

Additional acceptance: replay tests must verify ledger row count and balance, not only final UI. Simulate crash before/after transaction commit, after remote acceptance but before local ack, and queue duplicate delivery. Check event ordering and refresh concurrency. Test allocation sum under concurrent cross-channel purchases, shared pool identification and nonnegative balances. Track measurable P95 latencies with defined measurement windows; provider failures excluded only from documented normal-condition latency metric, not hidden.

### Definition of done per feature

- FR acceptance criteria satisfied; unit/integration/E2E coverage appropriate; no broken existing tests.
- Real permission checks, error handling, idempotency and observability present; migrations reviewed and rollback/recovery documented.
- UI responsive and accessible; no placeholders in enabled production paths.
- Provider capability verified for real integration; blocked/mock-only labeled and tracked.
- Documentation and `docs/implementation-status.md` updated; reviewer can reproduce tests.

Full release: all P0 and P0-G acceptance criteria passed for target channels, no unresolved critical/high severity defects, production approval/evidence and owner/seller UAT sign-off. If any gate is blocked, only explicitly approved partial release with precise capability labels, disabled actions and documented limitations is permitted.

## 13. Implementation roadmap and Codex work packages

16-week indicative plan from PRD, not a delivery promise; external approval delays excluded. Do not start real provider writes until gates pass. Parallelize mock-based work and permission discovery where safe.

| Phase | Indicative week | Work packages / deliverable | Exit gate |
|---|---|---|---|
| 0 | 1–2 | Repo discovery, provider PoC, legal/scopes/fees, ADRs, capability matrix | G1–G5 evaluated per provider, unresolved gates documented |
| 1 | 3–4 | Foundation, UI shell, auth, tenant/RBAC, DB, adapter interface, queues, CI/CD | FR-01/02 tests, cross-tenant checks, mock contract tests |
| 2 | 5–7 | Authorization, catalog, mapping, unified orders, historical sync, analytics | FR-03–08; approved read paths and fixture reconciliation |
| 3 | 8–10 | Inventory ledger, reservations, stock pools, baseline, write/reconciliation, audit and alerts | FR-09–16/19/20, G4 per provider, concurrency and timeout QA |
| 4 | 11–13 | Conversation persistence, inbox, text reply, assignment, notes, context, quick replies, SLA and audit | FR-21–29, G5 per channel, agent workflow QA |
| 5 | 14–16 | End-to-end, security, load, UAT, runbooks, restore drill and controlled release | G6, release checklist, signed scope |
| P1 | After stable MVP | Settlement, pricing, richer chat, approved automation and AI drafts | FR-17/18/30/31; separate approval and tests |

### Suggested task order

`WP-00` bootstrap & ADR → `WP-01` auth/workspace/RBAC → `WP-02` DB/contracts/queue foundation → `WP-03` adapter capability registry & mock provider → `WP-04` verified provider read/auth adapters → `WP-05` catalog/mapping → `WP-06` orders/history → `WP-07` sales dashboard → `WP-08` ledger/reservations → `WP-09` baseline/allocation → `WP-10` stock write/reconcile/sync center → `WP-11` inbox/message ingest → `WP-12` outbound reply → `WP-13` assignment/context/quick replies → `WP-14` SLA/report/audit → `WP-15` security, QA/UAT and deployment. Keep each work package independently testable; P1 starts only after scope approval.

### Implementation status template

```md
| FR / NFR | Work package | Status | Provider gate | Evidence / tests | Blockers |
|---|---|---|---|---|---|
| FR-01 | WP-01 | NOT_STARTED | N/A | — | — |
```

Allowed status: `NOT_STARTED`, `IN_PROGRESS`, `MOCK_ONLY`, `BLOCKED`, `IMPLEMENTED`, `VERIFIED`. A provider-gated feature cannot be VERIFIED for a channel solely by mock testing. Maintain per-channel status for gated FRs.

## 14. Environment and deployment guardrails

Illustrative environment variable names (adapt to actual repository and verified provider docs): `NODE_ENV`, `APP_URL`, `API_URL`, `DATABASE_URL`, `REDIS_URL`, `SESSION_SECRET`, `CREDENTIAL_ENCRYPTION_KEY_REF`, `SHOPEE_*`, `TIKTOK_COMMERCE_*`, `BLIBLI_*`, `OBJECT_STORAGE_*`, `MAIL_*`. Use explicit validated schema; fail safely when required variables absent. Provider environment switches and real-write feature flags default OFF outside approved environments. Never use public client env variables for secrets. Separate sandbox/staging/production credentials and databases; startup checks reject inconsistent production flags.

Docker services: web, API, worker/scheduler, PostgreSQL, Redis, reverse proxy; optionally object storage only if permitted. Isolate internal network; restrict database access; use persistent volumes and tested backup jobs. Deploy via reviewed CI/CD; health checks and metrics. Use backward-compatible migrations (expand/migrate/contract), no destructive auto-migration on startup. Rollback plan must account for already accepted remote writes; do not blindly undo them. Pause outbound jobs before major cutover, reconcile on resume, verify scopes and version compatibility. Production release requires explicit approval, secrets provisioning, migration/backup plan, rollback/runbook, and seller pilot. Do not execute deployment simply because this file describes it.

## 15. Open decisions and assumptions — do not silently resolve

| Owner | Decision |
|---|---|
| Product owner / seller | Confirm pilot volumes, shop limits, agent seats, history periods, single logical warehouse assumption |
| Product owner / inventory lead | Approve reserve status per provider, stock allocation/reduction/restoration policy, safety buffer, shortage handling, return inspection, opening baseline |
| CS supervisor | Assignment rules, business hours, holidays, target SLA, pending/reopen policy, message history and retention |
| Technical lead | Verify provider category, permissions, API version, endpoints, signing, quotas, shared listing resources, channel attribution, webhook/read-back semantics and chat eligibility |
| Legal / security | Provider agreements, seller consent, DPA, data retention/deletion, allowed third-party/AI usage, support access |
| Commercial | Actual API/partner fees, hosting sizing, support SLA, acceptance criteria and scope change pricing |

Planning reference only: HPP Rp80–120 juta; proposed sale price at 35% gross margin Rp123.1–184.6 juta; infrastructure Rp1.5–4 juta/month; hosting & maintenance selling price Rp3–7 juta/month. These are PRD budgeting assumptions, not quotations, verified API tariffs or measured capacity. Provider/partner fees excluded until confirmed. Do not implement billing from this section.

## 16. Source references and validation

Source: `PRD_Omnichannel_Commerce_IPTEKNESIA_v2.docx`, version 2.0, 3 December 2026. Provider URLs below are references carried over from that PRD, not independently re-verified for this MasterContext. Check current official documentation and actual granted scope before coding real integrations. Restricted developer console documents and executed agreements may supersede public material.

- Shopee Open Platform: https://open.shopee.com/
- TikTok Shop Partner Center: https://partner.tiktokshop.com/
- Integrated seller center announcement: https://newsroom.tiktok.com/tokopedia-dan-tiktok-shop-seller-center-resmi-diluncurkan?lang=id-ID
- TikTok Shop API update reference: https://partner.tiktokshop.com/docv2/page/pcr7j9rd
- TikTok Shop Inventory reference: https://partner.tiktokshop.com/docv2/page/update-inventory
- TikTok Shop Customer Service reference: https://partner.tiktokshop.com/docv2/page/send-message
- Blibli Seller API: https://seller-api.blibli.com/
- Blibli rate-limit / chat OTT reference: https://seller-api.blibli.com/docs/sections/20242/contents/21135

## 17. First instruction to Codex

For a new repository, begin with WP-00 only: inspect existing files, summarize current architecture, identify unresolved provider gates and propose ADRs for stack/auth/schema/tenant isolation. Create a traceable implementation plan mapping all 31 FRs and 7 NFRs to work packages and verification steps. Do not implement live integration or invent missing provider contracts. If the repository is empty and owner explicitly authorizes implementation, proceed to WP-01/WP-02 using mock-only provider access and secure defaults. At the end of every task, report actual test results and next dependency; do not promise completion without verification.

Recommended `AGENTS.md` excerpt (for repo root; merge with existing instructions rather than overwrite):

```md
# Repository instructions
Read `MasterContext.md` before any implementation. Use PRD v2.0 as product baseline.
Preserve tenant/shop isolation, immutable inventory ledger, provider capability gates,
idempotency and audit requirements. Never invent provider endpoints or enable live
writes without approval. Track FR/NFR IDs and tests in docs/implementation-status.md.
Follow existing repository conventions and run relevant checks before reporting completion.
```

---
End of MasterContext.md
