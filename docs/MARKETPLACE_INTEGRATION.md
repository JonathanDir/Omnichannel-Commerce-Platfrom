# Status integrasi marketplace

Belum ada koneksi marketplace live atau kredensial seller yang diverifikasi pada workspace ini. Sistem tidak menganggap persetujuan koneksi sebagai bukti bahwa semua scope tersedia.

| Kanal | Katalog/pesanan/stok | Chat masuk/balas | Status koneksi |
|---|---|---|---|
| Shopee | Mock saja | Mock saja | Mock saja |
| Tokopedia | Belum diverifikasi | Belum diverifikasi | Belum diverifikasi |
| TikTok Shop | Belum diverifikasi | Belum diverifikasi | Belum diverifikasi |
| Blibli | Belum diverifikasi | Belum diverifikasi | Belum diverifikasi |

Sebelum adapter live dibuat, catat dokumentasi resmi dan tanggal tinjau, jalur aplikasi/partner, izin akun, versi API, perilaku pagination/event, batas permintaan, error/retry, serta bukti PoC untuk kapabilitas yang bersangkutan. Jangan menyimpulkan bahwa API pesanan otomatis menyediakan API chat.

Mode mock harus selalu ditampilkan terpisah dari live. Tidak ada tombol pratinjau chat yang mengirim pesan. Token dan secret tidak boleh diletakkan di frontend atau source control. Matriks kapabilitas dan gerbang G1–G6 tersedia di [`integrations/capability-matrix.md`](integrations/capability-matrix.md) dan `MasterContext.md`.
