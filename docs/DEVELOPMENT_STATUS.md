# Status pengembangan

Ini adalah fondasi dan irisan awal implementasi, belum aplikasi MVP yang selesai. Rincian persyaratan ada di [`implementation-status.md`](implementation-status.md).

## Sudah tersedia

- Workspace TypeScript dengan Next.js, NestJS, Prisma/PostgreSQL, dan Redis dalam Docker Compose.
- UI responsif untuk ringkasan, pesanan, stok, inbox, anggota tim, koneksi kanal, dan laporan; halaman pesanan/stok/inbox/anggota terhubung ke API saat masuk.
- Session login/logout, seed owner dan role opsional berbasis environment, manajemen akun dasar, API Master SKU/listing, order list/summary, inbox lokal, dan inventaris dengan ledger, penyesuaian, buffer, reservasi, pemenuhan, idempotensi, audit/outbox, serta tenant scoping dasar.
- Inbox mendukung balasan berstatus `LOCAL_ONLY`, status/assignment, event simulasi masuk dengan deduplikasi, serta polling UI 15 detik.
- Kapabilitas provider ditandai mock atau belum diverifikasi; tidak ada operasi marketplace live.
- Dokumentasi arsitektur, database, API, setup, integrasi, testing, dan batas implementasi.

## Belum selesai

- Verifikasi migrasi dan endpoint database-backed dengan PostgreSQL aktif.
- Permission granular, pembatasan akses per toko, undangan, pembatasan laju, dan pengelolaan sesi admin.
- Form edit/mapping listing lengkap, sinkronisasi pesanan aktual dari provider dan detail fulfillment.
- Worker outbox/antrian, retry provider, webhooks terverifikasi, rekonsiliasi serta update UI real-time (inbox saat ini polling).
- Adapter mock operasional penuh dan simulasi event/replay/error; adapter provider live, OAuth, dan chat dua arah menunggu dokumentasi serta akses resmi.
- SLA, quick replies tersimpan, laporan ekspor, notifikasi, serta audit UI.
- UAT dan kesiapan deployment/produksi.

Jangan gunakan implementasi ini untuk operasi toko produksi sampai sisa verifikasi, kontrol keamanan, dan PoC provider selesai.
