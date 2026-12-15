# Repository instructions

Read `docs/prd/MasterContext.md` before implementation and use PRD v2 as the current product baseline. PRD v1 is archived context only.

- Do not invent marketplace endpoints, permissions, signatures, response windows, or API quotas.
- External provider adapters default to mock-only; live writes and customer messages remain disabled until capability evidence and owner approval exist.
- Enforce tenant and store authorization server-side, including jobs and real-time events.
- Keep inventory ledger immutable and make mutations atomic and idempotent.
- Display demo data as demo; do not mix it with live provider state.
- Keep the MVP within PRD scope: one logical warehouse; physical multi-warehouse, barcode/label workflows, and other extra prototype screens are out of scope pending approval.
- Map code and verification to FR/NFR IDs in `docs/implementation-status.md`.
- Run relevant checks after implementation and report actual results only.
