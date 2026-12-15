# Verifikasi saat ini

## Pemeriksaan yang pernah berhasil dijalankan

- `pnpm db:generate` — Prisma Client berhasil dibuat.
- `pnpm typecheck` — berhasil.
- `pnpm lint` — berhasil; saat ini mencakup frontend.
- `pnpm test` — 12 API suites / 42 API tests dan 1 web suite / 3 web tests lulus setelah penambahan audit log.
- `pnpm build` — API dan web build produksi lulus setelah perubahan audit UI terakhir.
- `./scripts/smoke-local.ps1` — berhasil terhadap PostgreSQL lokal: login, data workspace, stock adjustment/idempotency, reservasi/release, inbound mock/replay, dan reply `LOCAL_ONLY`.
- Prisma schema validation — berhasil.

## Belum diverifikasi

- Load test, tenant-isolation testing lintas dua workspace, security review independen, dan UAT: belum dilakukan.
- UAT browser lintas desktop/tablet/mobile, pengujian beban, keamanan independen, dan provider PoC: belum dilakukan.
- QA-01 sampai QA-14 dari PRD adalah skenario rencana, bukan hasil pengujian.

Jalankan kembali pemeriksaan kode dengan `pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build`. Untuk verifikasi database, hidupkan Docker Desktop, jalankan migrasi lokal, lalu uji dengan akun dan data lokal tanpa memakai toko produksi.
