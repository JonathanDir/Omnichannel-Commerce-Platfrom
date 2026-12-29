export const workspaceRoleDefinitions = [
  { code: "OWNER", label: "Owner", description: "Pemilik workspace dengan kendali penuh.", actions: ["Kelola akun dan role", "Atur koneksi dan kebijakan workspace", "Kelola stok, order, dan inbox", "Baca audit log dan laporan"] },
  { code: "ADMIN", label: "Administrator", description: "Mengelola anggota dan operasional workspace.", actions: ["Kelola akun dan role selain owner", "Kelola stok, order, produk, dan inbox", "Baca audit log dan laporan"] },
  { code: "MANAGER", label: "Manajer commerce", description: "Mengelola katalog, status order, inbox, dan laporan.", actions: ["Ubah status order", "Kelola produk dan pemetaan listing", "Kelola template, balasan, dan penugasan inbox", "Ekspor laporan dan baca audit log"] },
  { code: "INVENTORY_STAFF", label: "Staf inventaris", description: "Menjalankan perubahan persediaan internal.", actions: ["Sesuaikan saldo stok", "Ubah safety buffer", "Buat, lepas, dan penuhi reservasi"] },
  { code: "CS_SUPERVISOR", label: "Supervisor CS", description: "Mengawasi antrean dan penugasan percakapan.", actions: ["Baca dan balas percakapan", "Tugaskan percakapan", "Kelola template balasan"] },
  { code: "AGENT", label: "Agen CS", description: "Menangani percakapan pelanggan sesuai akses workspace.", actions: ["Baca percakapan", "Simpan balasan lokal"] },
  { code: "ANALYST", label: "Analis", description: "Mengakses ringkasan untuk analisis dan pelaporan.", actions: ["Ekspor laporan order", "Baca audit log"] },
  { code: "VIEWER", label: "Viewer", description: "Melihat informasi operasional yang diizinkan.", actions: ["Ekspor laporan order", "Baca audit log"] },
] as const;
