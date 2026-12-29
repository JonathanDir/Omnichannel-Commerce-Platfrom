# Implementation status

Workspace bootstrapped on 2026-12-11 after confirming that the supplied project folder contained no application source. Product baseline: PRD v2.0. PRD v1 remains archived historical context. Supabase-hosted PostgreSQL setup is documented in [`supabase.md`](setup/supabase.md); this is a configuration path, not proof of an active Supabase project or a completed Supabase Auth/RLS migration. See [`current-slice.md`](architecture/current-slice.md) for precise limitations.

Provider statuses are per channel/capability and remain `UNKNOWN`, `UNVERIFIED`, or `MOCK_ONLY` until official documentation, approved credentials, and PoC evidence are reviewed. No live operation is enabled.

| Requirement IDs | Scope | WP | Status | Evidence / remaining verification |
|---|---|---:|---|---|
| FR-01–02 | Session, tenant, team, RBAC | WP-01 | IN_PROGRESS | Login/session, access requests, one-time password reset, Google OAuth, Resend real-delivery and Mailtrap sandbox (dev-only) email providers, database-backed throttling, owner/admin member management and tenant-scoped handlers exist; verify auth migration on target DB, provider credentials, store-level membership and invitations remain |
| FR-03 | Seller connections/capabilities | WP-03–04 | MOCK_ONLY | Capability registry plus development-only mock inbound event; OAuth and provider PoC gates G1–G2 remain |
| FR-04–05 | Catalog, variants, Master SKU mapping | WP-05 | IN_PROGRESS | Tenant scoped list/create/update and listing mapping API; richer variant/media/CRUD UI remains |
| FR-06, FR-08 | Orders/history/checkpoint | WP-06 | IN_PROGRESS | Tenant scoped order list/filter and workspace seed data; provider sync, checkpoints and full detail workflow remain |
| FR-07 | Dashboard metrics | WP-07 | IN_PROGRESS | Workspace summary is aggregated from stored orders; date/filter analytics and sales series remain |
| FR-09–11, FR-19–20 | Ledger, reservations, pools, opening baseline | WP-08–09 | IN_PROGRESS | Tenant scoped balance, opening demo ledger, adjustment, buffer and reservation/release/fulfillment API; shared allocation and reconciliation remain |
| FR-12–14 | Stock push, webhooks, reconciliation, sync center | WP-10 | IN_PROGRESS | Outbox events are written; no worker/provider write path; G3–G4 remain |
| FR-15–16 | Report CSV/XLSX, alerts, audit | WP-14 | IN_PROGRESS | Order CSV export and tenant scoped paginated audit view exist; XLSX, operational alerts and SLA reports remain |
| FR-17–18 | Settlement, price updates | P1 | OUT_OF_SCOPE_FOR_MVP | Later scope only |
| FR-21–23 | Unified inbox, inbound/reply/history | WP-11–12 | IN_PROGRESS | Tenant scoped threads, history, local-only replies and mock inbound replay; provider sourced messages, actual two-way send and G5 remain |
| FR-24–29 | Assignment, status, context, templates, SLA, retention | WP-13–14 | IN_PROGRESS | Assignment/status and audit UI exist; quick replies persistence, SLA, privacy retention and controls remain |
| FR-30–31 | Rich messages, automation, AI drafts | P1 | OUT_OF_SCOPE_FOR_MVP | Human-reviewed later scope only |
| NFR-01–07 | Performance, sync, availability, backup, security, privacy, observability | WP-15 | NOT_STARTED | No deployment, security or load verification yet |

## Work-package state

| WP | Description | Status |
|---|---|---|
| WP-00 | Repository audit, requirements traceability, ADRs | COMPLETE |
| WP-01 | Workspace, sessions, tenant/RBAC | IN_PROGRESS |
| WP-02 | Database contracts, queue/outbox foundation | IN_PROGRESS |
| WP-03 | Adapter capability registry and mock provider | IN_PROGRESS |
| WP-04 | Verified provider authorization/read adapters | BLOCKED_ON_PROVIDER_GATES |
| WP-05 | Catalog, Master SKU, listing mapping | IN_PROGRESS |
| WP-06 | Order ingestion, normalization and history | IN_PROGRESS |
| WP-07 | Workspace dashboard aggregation | IN_PROGRESS |
| WP-08 | Inventory ledger and reservations | IN_PROGRESS |
| WP-09 | Shared stock allocation and opening baseline | IN_PROGRESS |
| WP-10 | Outbox worker, stock sync and reconciliation | NOT_STARTED |
| WP-11 | Unified inbox, history and assignment | IN_PROGRESS |
| WP-12 | Outbound provider messaging | BLOCKED_ON_PROVIDER_GATES |
| WP-13 | Templates, SLA and team routing | IN_PROGRESS |
| WP-14 | Reports, alerts and audit views | IN_PROGRESS |
| WP-15 | Security, observability, UAT and release readiness | NOT_STARTED |

### Verification

Auth slice verification (2026-12-29): after Mailtrap support, the focused auth service suite passes (8 tests), `pnpm typecheck` passes, and `pnpm --filter @ipteknesia/api build` passes. Mailtrap Email Sandbox SMTP is supported for development-only reset flow tests; it captures rather than delivers messages, and the API refuses sandbox mode in production. No live database, Google OAuth, Resend delivery, or Mailtrap SMTP connection has been exercised.

Executed checks: dependency install, Prisma Client generation/schema validation, `pnpm typecheck`, `pnpm lint`, `pnpm test` (12 API suites / 42 API tests and 1 web suite / 3 web tests), seed TypeScript, and `pnpm build` all pass. Local PostgreSQL migrations and mock seed pass, and `./scripts/smoke-local.ps1` passes through audit and CSV endpoints as well as core stock and inbox flows. Lint currently covers frontend; API/database are typechecked.

PostgreSQL migrations and local demo seed were applied successfully. The smoke check exercised login, stock adjustment/idempotency, reservation/release, mock inbound/replay, and local-only reply. Visual browser review, provider PoCs, security review, broader database testing, and UAT remain. See [`TESTING.md`](TESTING.md).

The source PRD's 14 QA cases remain planned scenarios, not test results.

### Current UI update — barcode lookup

The web navigation now includes a read-only `Scan barcode` workspace screen. It can look up an exact Master SKU from workspace inventory when signed in, or clearly marked demo inventory otherwise; manual/scanner input and a browser camera path are provided. This is UI groundwork only and does **not** complete FR-34: the current product model has no barcode alias registry, so EAN/UPC/QR values cannot resolve to a product yet. No scan action changes inventory. Barcode registry, labels, warehouse receive/issue/count, pick/pack, POS, and accounting remain outside the approved MVP scope unless the Product Owner approves a scope change (see `AGENTS.md` and the proposed extension blueprint).

### Menu UI refinement — demo screens

The Products & SKU, Barcode & Label, Stock Opname, Picking & Packing, CS Analytics, Sync Center, and Workspace Settings screens now use page-specific layouts with clearer filters, status labels, summary panels, and responsive presentation based on the supplied UX reference archive. These are explicitly marked as demo/pratinjau UI; actions do not persist, print labels, mutate inventory, run synchronization, or send customer messages. Product/catalog UI is visual groundwork for FR-05; Sync Center is visual groundwork for FR-12–14; CS Analytics/settings are presentation groundwork for FR-24–29. Barcode/label, stock opname, and picking workflows remain prototype screens outside approved MVP scope and do not complete their requirements. Provider state remains unconnected and no new backend or provider capability was introduced.

### Demo catalog and UI consistency update

The local demo catalog now contains 11 sample SKUs: nine electronic accessories/peripherals and two digital items (voucher codes and software licenses). Product labels, images, available quantities, order dates/statuses, dashboard summaries and channel totals are derived from the same clearly marked demo fixtures. Order search/channel/status filters and inbox tabs now filter their visible rows. Product category/kind are presentation-only because the current Product API/schema persists only SKU, name and variant; the create form remains limited to those supported fields. Digital inventory quantities in demo views represent available codes/licenses. No sample rows were inserted into the database and no marketplace/provider integration was enabled.

### Account and user administration refinement — 2026-12-15

The workspace user page supports admin account creation, search/filter, role assignment, activation, profile editing, and the fixed role summary. User approval now also lists pending access requests and lets owner/admin approve a request as Viewer or reject it; decisions are written to the audit log. Custom per-user permissions and invitations remain out of scope.

### Login and role access refinement   2026-12-15

The web application requires an active, approved server session before showing the workspace. Login uses workspace code, email and password, with role-specific landing and navigation. Public register requests access to an existing workspace as a pending, inactive Viewer; owner/admin review it in Manajemen User. Password recovery has neutral request copy, hashed one-time 30-minute tokens, email delivery through Resend, and session revocation after a reset. Google sign-in uses authorization code, PKCE, state, nonce, verified email and workspace-bound account linking. The local `.env` currently has no Google OAuth or Resend email settings, so `/auth/providers` reports both capabilities unavailable; Google login and reset-email delivery cannot complete until the owner's provider credentials and verified sender are configured. Database migration state must also be checked against the target database before claiming end-to-end readiness. Automated service tests cover password verification, approved login, inactive-user rejection, and reset token delivery/consumption; provider callback and browser E2E tests remain outstanding.

Read APIs now restrict order data to owner/admin/manager and product/inventory data to authorized operational roles. CS agents only list, read, update, or reply to conversations assigned to their account. Analyst/viewer report exports redact customer names. These are fixed role checks for the current MVP, not configurable per-user permission overrides. Marketplace connections remain inactive.

### Menu content alignment — Inventory, Customer Service, and Monitoring

The Inventory screen now separates the existing workspace balance view from stock movement history and reservation history. Movement and reservation tabs read the current inventory APIs; they do not imply separate purchase receiving, stock issue, opening-stock approval, or allocation workflows. Those operations are not represented as active features because the current implementation does not provide those workflows. The Products & SKU page focuses on catalog fields and categories, while Inventory owns stock balance and movement information.

CS Analytics summarizes conversations returned by the current workspace conversation endpoint, including loaded count, pending/resolved status, channel distribution, and assigned workload. Response-time and SLA attainment are not presented because the current view does not establish those measurements. Unified Inbox remains the work surface for conversation status and assignment.

Workspace Settings now groups workspace identity and informational summaries for conversation, inventory, SLA/business hours, and data retention. These policy values are informational and are not saved as configurable settings. Sync Center presents the processing stages and clearly states that no live sync history or conflict records are available. Reports retain the workspace order CSV and links to source pages; the notification tab states that no notification feed is currently available and links to the relevant operational pages.

Reference screenshots contain illustrative figures. No screenshot figures were copied as operational data. Demo catalog values remain labelled as examples, and no marketplace connection or live synchronization was enabled.

### Barcode and warehouse lookup presentation

Barcode & Label now displays the demo catalog, the four local-only lookup aliases, product detail, and quick-copy actions. The barcode pattern is a visual illustration and is explicitly marked as non-scannable; the product schema has no barcode registry or shipping receipt field. Warehouse Scan keeps exact Master SKU lookup for workspace data and local alias lookup for demo data, shows the existing stock fields, filters the current browser-session lookup history by date/search, and exports only that session history to CSV. The history is not persisted. This presentation does not implement barcode registration, label printing, camera scanning, shelf locations, shipment receipt numbers, or marketplace-generated tracking data.


### Navigation and responsive presentation refinement

Sidebar groups and visible labels now use consistent Indonesian terminology. Existing internal page IDs and role-based menu filtering remain unchanged so callbacks and navigation state continue to point to the same views. Breadcrumb labels follow the visible menu names. The mobile drawer closes on Escape, locks background scrolling while open, and exposes its expanded state to assistive technology. Navigation items truncate within their column with the full label available as a tooltip; the navigation list scrolls independently from the fixed sidebar help/profile controls. The top-bar notification control opens the existing Notifications tab in Reports & Notifications; workspace search remains explicitly marked as unavailable. No backend, provider, database, or authentication behavior was changed.
### Navigation and workspace settings information architecture — 2026-12-28

Navigation labels, icons, role visibility, landing views, page-mode labels, and settings-tab destinations are sourced from `apps/web/src/lib/app-ui-config.ts`. Existing internal page IDs remain stable; the web application uses a single Next.js `/` route with client-side page state rather than one URL route per sidebar item. Settings links for Pengguna & Peran, Integrasi, and Notifikasi route to the existing Manajemen User, Marketplace & Toko, and Laporan & Notifikasi views. There is no second user-management page or settings route to maintain.

The settings page presents workspace/session details, a single channel status summary, horizontally scrollable tabs, and responsive policy cards. It is read-only: workspace identity comes from the authenticated session, integration counts derive from the existing channel capability registry, and unavailable user/template totals are shown as unavailable rather than copied from illustrative reference figures. Save/cancel controls are disabled because no settings persistence API exists. No dirty-state or local persistence is claimed. No API contract, database schema, or authentication behavior changed.

The sidebar keeps independent scrolling, role-based visibility, resize support, and mobile off-canvas behavior. Preview-only warehouse/catalog views carry a preview marker. Product & SKU remains the catalog preview; Persediaan remains the existing stock balance/movement surface; Stock Opname and Pengambilan & Pengemasan remain preview-only. These labels do not represent additional inventory workflows or backend capabilities. Historical internal page IDs have not been renamed, so no URL redirect was needed.
