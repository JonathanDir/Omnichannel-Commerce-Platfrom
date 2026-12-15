# Model database

PostgreSQL adalah penyimpanan utama. Seluruh entitas bisnis memiliki `tenantId`; query privat harus mengambil tenant dari session server, bukan mempercayai tenant yang dikirim browser.

## Entitas

| Entitas | Kegunaan |
|---|---|
| `Tenant`, `User`, `Session` | Workspace, akun anggota, dan sesi server-side |
| `Store` | Toko per kanal beserta status koneksi dan kapabilitas |
| `Product`, `Listing` | Master SKU dan listing per toko |
| `StockPool`, `StockBalance` | Pool stok logis dan saldo proyeksi per produk |
| `StockMovement` | Ledger delta stok yang append-only |
| `StockReservation` | Reservasi, pelepasan, dan pemenuhan stok berdasarkan referensi pesanan |
| `Order`, `OrderLine` | Pesanan dan baris produk |
| `Conversation`, `Message` | Percakapan dan pesan lintas kanal |
| `AuditEvent` | Riwayat tindakan pengguna |
| `OutboxEvent` | Catatan pekerjaan domain untuk pemrosesan asinkron mendatang |

## Integritas dan batas saat ini

Unique key gabungan dan foreign key tenant membantu mencegah relasi lintas workspace. Ledger stok dilindungi trigger SQL dari `UPDATE` dan `DELETE`; koreksi dilakukan dengan movement baru. Saldo menyimpan proyeksi `onHand`, `reserved`, dan `buffer`. Reservasi memakai transaksi serializable dan advisory lock; pemenuhan mengurangi stok fisik serta reservasi secara bersamaan.

Skema awal serta trigger tersedia di `packages/database/prisma/migrations/`. Migrasi belum diterapkan ke layanan PostgreSQL lokal pada sesi ini karena Docker Desktop tidak aktif. Retensi, pencadangan, dan pemulihan belum diuji.
