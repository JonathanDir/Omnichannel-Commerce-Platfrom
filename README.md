# IPTEKNESIA Commerce Desk

Workspace implementasi aplikasi Omnichannel Commerce & Customer Service Management. PRD v2 menjadi baseline produk; status kerja rinci berada di [`docs/implementation-status.md`](docs/implementation-status.md).

## Teknologi

- `apps/web`: Next.js App Router, React, TypeScript.
- `apps/api`: NestJS REST API (`/api/v1`).
- `packages/contracts`: tipe bersama untuk kanal dan data operasional.
- `packages/database`: Prisma ORM dan PostgreSQL.
- Redis disediakan pada `docker-compose.yml` sebagai fondasi antrian kerja.

## Menyiapkan mesin lokal

Prasyarat: Node.js 24 LTS, pnpm 12, dan Docker Desktop.

1. Salin `.env.example` menjadi `.env`. Isi `SEED_WORKSPACE_*` dan `SEED_OWNER_*` secara lokal untuk membuat akun owner pertama. Kata sandi seed minimal 12 karakter.
2. Jalankan `docker compose up -d` untuk PostgreSQL dan Redis.
3. Jalankan `pnpm install`.
4. Jalankan `pnpm db:generate`, lalu `pnpm db:migrate`.
5. Jalankan `pnpm db:seed`. Seed tidak memiliki password bawaan. Untuk contoh data lokal, set `SEED_DEMO_DATA=true` (hanya non-production) sebelum seed. Akun Admin, Staf Inventaris, dan Supervisor CS bersifat opsional; isi pasangan `SEED_ADMIN_*`, `SEED_INVENTORY_*`, dan `SEED_CS_*` dengan kata sandi lokal masing-masing.
6. Jalankan `pnpm dev`; web tersedia di `http://localhost:3000`, halaman masuk di `/login`, dan API di `http://localhost:4000/api/v1/health`.

> Catatan: aplikasi mendukung data workspace dan mode contoh. `SEED_DEMO_DATA=true` membuat data simulasi bertanda mock. API inbox menyimpan balasan dengan status `LOCAL_ONLY`; pesan tidak dikirim ke marketplace. Koneksi marketplace live masih menunggu dokumentasi, izin, dan kredensial resmi. Jangan masukkan token toko nyata ke browser.

## Perintah pemeriksaan

`pnpm typecheck`, `pnpm lint`, `pnpm test`, dan `pnpm build` tersedia di root. Lint saat ini memeriksa frontend; API dan database diperiksa dengan TypeScript. Setelah migrasi dan `pnpm db:seed` dengan `SEED_DEMO_DATA=true`, jalankan `./scripts/smoke-local.ps1` di PowerShell untuk menguji alur login, stok, reservasi, dan inbox mock terhadap database lokal.

Endpoint yang tersedia beserta batas kapabilitasnya dicatat di [`docs/api/current-endpoints.md`](docs/api/current-endpoints.md) dan [`docs/integrations/capability-matrix.md`](docs/integrations/capability-matrix.md).
