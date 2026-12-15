# API aplikasi

Base URL lokal: `http://localhost:4000/api/v1`. Endpoint ini milik IPTEKNESIA Commerce Desk, bukan endpoint marketplace. Rincian ringkas ada di [`api/current-endpoints.md`](api/current-endpoints.md).

Endpoint privat memakai cookie session HttpOnly. Request mutasi juga harus berasal dari Origin aplikasi yang dipercaya. ID tenant diambil dari session; browser tidak dapat memilih tenant untuk operasi tersebut.

| Method | Path | Akses | Fungsi |
|---|---|---|---|
| GET | `/health` | Publik | Status proses dan mode provider |
| GET | `/integrations/capabilities` | Publik | Status kapabilitas yang diketahui |
| POST | `/auth/login` | Publik + Origin | Login workspace dan membuat session |
| GET | `/auth/me` | Session | Membaca pengguna dan workspace aktif |
| POST | `/auth/logout` | Session + Origin | Menghapus session server-side |
| GET | `/inventory/products` | Session | Membaca saldo SKU dalam tenant |
| POST | `/inventory/products/:productId/adjustments` | Owner/admin + session + Origin + `Idempotency-Key` | Menambah movement penyesuaian stok secara transaksional |

Penyesuaian stok menolak hasil stok negatif atau stok tersedia di bawah reservasi dan buffer. Event outbox saat ini hanya disimpan; belum ada worker yang mengirim perubahan ke marketplace.
