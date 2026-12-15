# Arsitektur aplikasi saat ini

## Susunan komponen

- `apps/web`: antarmuka Next.js/React. Halaman operasional saat ini memakai fixture demo dan menandai statusnya dengan jelas.
- `apps/api`: REST API NestJS pada `/api/v1`; validasi request memakai `class-validator` dan session guard untuk endpoint privat.
- `packages/database`: Prisma 7, skema PostgreSQL, migrasi SQL, dan seed owner yang memakai environment variables.
- `packages/contracts`: tipe data lintas aplikasi.
- PostgreSQL menyimpan data transaksional; Redis ada di Compose sebagai fondasi antrean, tetapi worker belum diimplementasikan.

## Alur yang sudah tersedia

Login memeriksa workspace, email, dan kata sandi; kata sandi diverifikasi menggunakan scrypt. Server membuat token acak, hanya menyimpan hash token ke tabel session, lalu mengirim token melalui cookie HttpOnly dan SameSite Strict. Mutasi cookie dilindungi pemeriksaan Origin.

Penyesuaian stok membaca tenant dari session, memvalidasi role owner/admin, memeriksa kunci idempotensi, lalu dalam transaksi serializable memperbarui proyeksi saldo serta menambahkan movement, audit event, dan outbox event. Trigger PostgreSQL mencegah perubahan atau penghapusan movement.

## Batas integrasi

Belum ada adapter marketplace live, OAuth, webhook, worker outbox, atau pengiriman chat. Capability API menyatakan Shopee `MOCK_ONLY`; kanal lain `UNVERIFIED`. Tidak ada angka dashboard yang dianggap data toko nyata. Detail berikutnya tercatat di [`architecture/current-slice.md`](architecture/current-slice.md) dan [`integrations/capability-matrix.md`](integrations/capability-matrix.md).

## Keputusan teknis

Fondasi dipilih sebagai TypeScript monorepo dengan Next.js, NestJS, Prisma/PostgreSQL, dan Redis untuk mendukung UI dan API terpisah serta domain transaksi. Rincian keputusan awal ada di [`adr/0001-greenfield-stack.md`](adr/0001-greenfield-stack.md).
