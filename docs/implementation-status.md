# Implementation status

Workspace bootstrapped on 2026-12-11 after confirming that the supplied project folder contained no application source. Product baseline: PRD v2.0. PRD v1 remains archived historical context. See [`current-slice.md`](architecture/current-slice.md) for precise limitations.

Provider statuses are per channel/capability and remain `UNKNOWN`, `UNVERIFIED`, or `MOCK_ONLY` until official documentation, approved credentials, and PoC evidence are reviewed. No live operation is enabled.

| Requirement IDs | Scope | WP | Status | Evidence / remaining verification |
|---|---|---:|---|---|
| FR-01–02 | Session, tenant, team, RBAC | WP-01 | IN_PROGRESS | Login/session, owner/admin member management, role seeds, and tenant scoped handlers exist; database runtime, store-level membership, invites and rate limiting remain |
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

Executed checks: dependency install, Prisma Client generation/schema validation, `pnpm typecheck`, `pnpm lint`, `pnpm test` (12 API suites / 42 API tests and 1 web suite / 3 web tests), seed TypeScript, and `pnpm build` all pass. Local PostgreSQL migrations and mock seed pass, and `./scripts/smoke-local.ps1` passes through audit and CSV endpoints as well as core stock and inbox flows. Lint currently covers frontend; API/database are typechecked.

PostgreSQL migrations and local demo seed were applied successfully. The smoke check exercised login, stock adjustment/idempotency, reservation/release, mock inbound/replay, and local-only reply. Visual browser review, provider PoCs, security review, broader database testing, and UAT remain. See [`TESTING.md`](TESTING.md).

The source PRD's 14 QA cases remain planned scenarios, not test results.

### Current UI update — barcode lookup

The web navigation now includes a read-only `Scan barcode` workspace screen. It can look up an exact Master SKU from workspace inventory when signed in, or clearly marked demo inventory otherwise; manual/scanner input and a browser camera path are provided. This is UI groundwork only and does **not** complete FR-34: the current product model has no barcode alias registry, so EAN/UPC/QR values cannot resolve to a product yet. No scan action changes inventory. Barcode registry, labels, warehouse receive/issue/count, pick/pack, POS, and accounting remain outside the approved MVP scope unless the Product Owner approves a scope change (see `AGENTS.md` and the proposed extension blueprint).

### Menu UI refinement — demo screens

The Products & SKU, Barcode & Label, Stock Opname, Picking & Packing, CS Analytics, Sync Center, and Workspace Settings screens now use page-specific layouts with clearer filters, status labels, summary panels, and responsive presentation based on the supplied UX reference archive. These are explicitly marked as demo/pratinjau UI; actions do not persist, print labels, mutate inventory, run synchronization, or send customer messages. Product/catalog UI is visual groundwork for FR-05; Sync Center is visual groundwork for FR-12–14; CS Analytics/settings are presentation groundwork for FR-24–29. Barcode/label, stock opname, and picking workflows remain prototype screens outside approved MVP scope and do not complete their requirements. Provider state remains unconnected and no new backend or provider capability was introduced.

### Demo catalog and UI consistency update

The local demo catalog now contains 11 sample SKUs: nine electronic accessories/peripherals and two digital items (voucher codes and software licenses). Product labels, images, available quantities, order dates/statuses, dashboard summaries and channel totals are derived from the same clearly marked demo fixtures. Order search/channel/status filters and inbox tabs now filter their visible rows. Product category/kind are presentation-only because the current Product API/schema persists only SKU, name and variant; the create form remains limited to those supported fields. Digital inventory quantities in demo views represent available codes/licenses. No sample rows were inserted into the database and no marketplace/provider integration was enabled.
