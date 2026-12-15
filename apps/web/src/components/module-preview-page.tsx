"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Activity, ArrowRight, Barcode,
  ChevronDown, CircleAlert, Clock3, Download, FileText, Filter, Layers3,
  Package, PackageCheck, Plus, RefreshCw, Search, Settings2, ShieldCheck,
  ShoppingBag, Truck, Users, Warehouse,
} from "lucide-react";
import { channels, products } from "@/lib/demo-data";

type ModulePage = "Produk & SKU" | "Barcode & Label" | "Stock Opname" | "Picking & Packing" | "CS Analytics" | "Sync Center" | "Pengaturan";
type Notice = (message: string) => void;
type Row = { id: string; title: string; detail: string; tag: string; tone: "good" | "warn" | "muted" | "blue"; meta: string; image?: string };

const productRows: Row[] = products.map((product, index) => ({
  id: product.sku, title: product.name, detail: `${product.sku} · ${product.variant}`,
  tag: index === 3 ? "Perlu ditinjau" : "Terpetakan", tone: index === 3 ? "warn" : "good",
  meta: `${product.kind} · ${product.onHand - product.reserved - product.buffer} unit tersedia · ${product.listings} listing contoh`, image: product.image,
}));

const pageData: Record<Exclude<ModulePage, "Produk & SKU">, { eyebrow: string; title: string; description: string; action: string; stats: [string, string, string][]; rows: Row[] }> = {
  "Barcode & Label": {
    eyebrow: "WAREHOUSE MANAGEMENT", title: "Barcode & Label", description: "Lihat rancangan registrasi kode dan alur label produk dalam satu tempat.", action: "Buat pratinjau label",
    stats: [["Produk contoh", String(products.length), "Dari katalog demo"], ["Alias lookup demo", "4", "Untuk alur scan lokal"], ["Tanpa alias demo", String(products.length - 4), "Barcode belum tersedia"], ["Cetak", "Nonaktif", "Menunggu persetujuan"]],
    rows: products.map((p, i) => ({ id: p.sku, title: p.name, detail: `${p.sku} · ${p.variant}`, tag: i < 4 ? "Alias demo" : "Belum tersedia", tone: i < 4 ? "blue" : "muted", meta: i < 4 ? "Lookup lokal saja · bukan barcode resmi" : "Belum ada barcode terdaftar", image: p.image })),
  },
  "Stock Opname": {
    eyebrow: "WAREHOUSE MANAGEMENT", title: "Stock Opname", description: "Rancangan alur hitung stok, tinjau selisih, dan persetujuan perubahan inventaris.", action: "Buat sesi demo",
    stats: [["Sesi berjalan", "0", "Belum ada sesi nyata"], ["Perlu ditinjau", "0", "Menunggu data"], ["SKU katalog", String(products.length), "Data demo"], ["Gudang", "1 logis", "Sesuai batas MVP"]],
    rows: [{ id: "DEMO-OPN-01", title: "Contoh sesi hitung stok", detail: "Gudang utama · hanya tampilan", tag: "Contoh alur", tone: "blue", meta: "Belum dibuat atau disimpan" }],
  },
  "Picking & Packing": {
    eyebrow: "WAREHOUSE MANAGEMENT", title: "Picking & Packing", description: "Pratinjau antrean pengambilan dan pengepakan berdasarkan pesanan contoh.", action: "Lihat alur picking",
    stats: [["Antrean contoh", "3", "Data simulasi"], ["Sedang diproses", "1", "Tidak tersimpan"], ["Siap dikemas", "1", "Contoh alur"], ["Selesai", "1", "Contoh alur"]],
    rows: [
      { id: "DEMO-PICK-021", title: "Pesanan #IP-284190", detail: "Shopee · Nadya Putri · 2 item", tag: "Menunggu", tone: "warn", meta: "Belum ada aksi gudang" },
      { id: "DEMO-PICK-018", title: "Pesanan #IP-284185", detail: "Tokopedia · Dewi Anggraini · 3 item", tag: "Dalam contoh proses", tone: "blue", meta: "Progres simulasi 1 dari 3" },
      { id: "DEMO-PICK-014", title: "Pesanan #IP-284179", detail: "Blibli · Andi Saputra · 1 item", tag: "Contoh selesai", tone: "good", meta: "Tidak mengubah status pesanan" },
    ],
  },
  "CS Analytics": {
    eyebrow: "CUSTOMER SERVICE", title: "Analitik Customer Service", description: "Gambaran metrik yang dapat ditinjau setelah sumber percakapan dan periode laporan tersedia.", action: "Ekspor belum tersedia",
    stats: [["Percakapan", "—", "Belum ada sumber live"], ["Menunggu balasan", "—", "Belum terhubung"], ["Waktu respons", "—", "Belum dapat dihitung"], ["SLA", "Belum diatur", "Kebijakan workspace"]],
    rows: [{ id: "cs-volume", title: "Volume percakapan", detail: "Grafik akan tampil setelah sumber data diverifikasi", tag: "Menunggu koneksi", tone: "muted", meta: "Data pelanggan tidak disimulasikan" }, { id: "cs-agent", title: "Performa agen", detail: "Respons, penyelesaian, dan beban kerja tim", tag: "Menunggu data", tone: "muted", meta: "Tidak ada metrik agen contoh" }],
  },
  "Sync Center": {
    eyebrow: "INTEGRASI & MONITORING", title: "Sync Center", description: "Status kesiapan kanal dan gambaran pemantauan sinkronisasi. Koneksi live belum aktif.", action: "Periksa kesiapan kanal",
    stats: [["Kanal", "4", "Label bisnis"], ["Terhubung", "0", "Belum ada koneksi live"], ["Sinkronisasi", "Tidak berjalan", "Provider belum aktif"], ["Konflik", "—", "Belum ada data sinkron"]],
    rows: channels.map((channel) => ({ id: channel.channel, title: channel.displayName, detail: channel.note, tag: channel.connection === "mock_only" ? "Mock saja" : "Belum diverifikasi", tone: "muted", meta: "Sinkronisasi tidak berjalan" })),
  },
  "Pengaturan": {
    eyebrow: "ADMINISTRATION", title: "Pengaturan workspace", description: "Pusat kebijakan dan preferensi workspace. Kontrol berstatus demo belum menyimpan perubahan.", action: "Tinjau pengaturan",
    stats: [["Workspace", "IPTEKNESIA", "Pratinjau"], ["Gudang logis", "Gudang utama", "Satu gudang"], ["Anggota", "Kelola anggota", "Buka menu Anggota"], ["Integrasi", "Nonaktif", "Menunggu verifikasi"]],
    rows: [
      { id: "workspace", title: "Profil workspace", detail: "Nama organisasi dan informasi dasar", tag: "Pratinjau", tone: "blue", meta: "Perubahan belum disimpan" },
      { id: "inventory", title: "Kebijakan inventaris", detail: "Buffer stok dan aturan alokasi", tag: "Perlu keputusan", tone: "warn", meta: "Nilai kebijakan belum dikonfigurasi" },
      { id: "sla", title: "Jam layanan & SLA", detail: "Jam kerja, target respons, dan eskalasi", tag: "Belum diatur", tone: "muted", meta: "Menunggu keputusan tim" },
      { id: "retention", title: "Privasi & retensi data", detail: "Masa simpan percakapan dan audit", tag: "Belum diatur", tone: "muted", meta: "Menunggu kebijakan resmi" },
    ],
  },
};

const tabOptions: Record<ModulePage, string[]> = {
  "Produk & SKU": ["Semua", "Elektronik", "Digital", "Terpetakan", "Perlu ditinjau"],
  "Barcode & Label": ["Registry", "Buat label", "Riwayat cetak"],
  "Stock Opname": ["Semua sesi", "Berjalan", "Menunggu review"],
  "Picking & Packing": ["Semua", "Menunggu", "Dalam proses", "Selesai"],
  "CS Analytics": ["Ringkasan", "Performa agen", "SLA"],
  "Sync Center": ["Status kanal", "Riwayat sync", "Konflik"],
  "Pengaturan": ["Workspace", "Inventaris", "Layanan", "Privasi"],
};

function StatCard({ label, value, detail, index }: { label: string; value: string; detail: string; index: number }) {
  const Icon = [PackageCheck, Layers3, CircleAlert, Activity][index % 4];
  return <article className="module-stat panel"><span className={`module-stat-icon module-tone-${index % 4}`}><Icon size={17}/></span><div><small>{label}</small><strong>{value}</strong><em>{detail}</em></div></article>;
}

function RowCard({ row, onOpen }: { row: Row; onOpen: () => void }) {
  return <article className="module-row"><div className="module-row-icon">{row.image ? <Image src={row.image} alt="" width={40} height={34}/> : <Package size={17}/>}</div><div className="module-row-main"><strong>{row.title}</strong><small>{row.detail}</small></div><span className={`module-status module-status-${row.tone}`}><i/>{row.tag}</span><span className="module-row-meta">{row.meta}</span><button className="module-row-action" aria-label={`Lihat ${row.title}`} onClick={onOpen}><ArrowRight size={15}/></button></article>;
}

export function ModulePreviewPage({ page, notify }: { page: ModulePage; notify: Notice }) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState(tabOptions[page][0]);
  const isProducts = page === "Produk & SKU";
  const info = isProducts ? { eyebrow: "COMMERCE · KATALOG", title: "Produk & SKU", description: "Katalog contoh elektronik dan produk digital beserta SKU, kategori, ketersediaan, dan listing demo.", action: "Tambah produk", stats: [["Master SKU", String(products.length), "Katalog contoh"], ["Listing marketplace", String(products.reduce((sum, item) => sum + item.listings, 0)), "Jumlah listing demo"], ["Elektronik", String(products.filter((item) => item.kind === "Elektronik").length), "Produk fisik"], ["Produk digital", String(products.filter((item) => item.kind === "Digital").length), "Kuota kode/lisensi demo"]] as [string, string, string][], rows: productRows } : pageData[page];
  const currentRows = page === "Barcode & Label" && tab === "Buat label"
    ? products.map((p) => ({ id: p.sku, title: p.name, detail: `${p.sku} · ${p.variant}`, tag: "Siap dipilih", tone: "blue" as const, meta: "Label hanya pratinjau · belum dicetak", image: p.image }))
    : page === "Barcode & Label" && tab === "Riwayat cetak" ? [] : info.rows;
  const filteredRows = currentRows.filter((row) => {
    const matchesQuery = `${row.id} ${row.title} ${row.detail} ${row.tag}`.toLocaleLowerCase().includes(query.toLocaleLowerCase());
    const matchesTab = ["Semua", "Registry", "Semua sesi", "Ringkasan", "Status kanal", "Workspace", "Buat label", "Riwayat cetak"].includes(tab)
      || (page === "Picking & Packing" && tab === "Dalam proses" && row.tag === "Dalam contoh proses")
      || row.tag.toLocaleLowerCase().includes(tab.toLocaleLowerCase())
      || row.title.toLocaleLowerCase().includes(tab.toLocaleLowerCase())
      || row.meta.toLocaleLowerCase().includes(tab.toLocaleLowerCase());
    return matchesQuery && matchesTab;
  });

  const handleAction = () => {
    if (page === "Pengaturan") return notify("Pengaturan masih berupa rancangan; tidak ada perubahan yang disimpan.");
    if (page === "CS Analytics") return notify("Ekspor menunggu data percakapan dan laporan tersedia.");
    if (page === "Sync Center") return notify("Koneksi belum aktif. Tidak ada sinkronisasi yang dijalankan.");
    notify(`${info.action}: pratinjau UI saja, belum menyimpan atau mengubah data.`);
  };

  const titleIcon = page === "Barcode & Label" ? Barcode : page === "Picking & Packing" ? Truck : page === "CS Analytics" ? Users : page === "Sync Center" ? RefreshCw : page === "Pengaturan" ? Settings2 : page === "Stock Opname" ? Warehouse : ShoppingBag;
  const TitleIcon = titleIcon;
  return <>
    <section className="module-page-heading"><div className="module-heading-icon"><TitleIcon size={21}/></div><div className="module-heading-copy"><div className="eyebrow">{info.eyebrow} <span>· PRATINJAU DEMO</span></div><h1>{info.title}<span className="heading-period">.</span></h1><p>{info.description}</p></div><button className="button-primary module-heading-action" onClick={handleAction}><Plus size={15}/>{info.action}</button></section>
    <div className="module-preview-note"><ShieldCheck size={16}/><span>Ini adalah tampilan demo untuk evaluasi alur. Data tidak berasal dari marketplace dan aksi tidak menyimpan, mencetak, mengirim, atau mengubah stok.</span><span className="module-demo-pill">DEMO</span></div>

    <section className="module-stat-grid">{info.stats.map(([label, value, detail], index) => <StatCard key={label} label={label} value={value} detail={detail} index={index}/>)}</section>

    {page === "CS Analytics" && <section className="module-insight-grid"><article className="module-insight panel"><div className="module-insight-title"><div><small>RINGKASAN PERIODE</small><h2>Aktivitas percakapan</h2></div><span className="module-pending-pill"><Clock3 size={12}/> Menunggu sumber</span></div><div className="module-chart-empty"><span><Activity size={20}/></span><strong>Grafik akan muncul setelah koneksi percakapan tersedia</strong><small>Tampilan ini tidak memakai percakapan atau metrik agen rekaan.</small></div></article><article className="module-insight module-sla-card panel"><div className="module-insight-title"><div><small>KESEHATAN LAYANAN</small><h2>Target respons</h2></div><span className="module-muted-icon"><Clock3 size={16}/></span></div><div className="module-sla-placeholder"><strong>Belum diatur</strong><p>Jam layanan dan target SLA dapat ditetapkan pada pengaturan workspace setelah disepakati.</p><button className="text-link" onClick={() => notify("Pengaturan SLA masih rancangan dan belum disimpan.")}>Lihat rancangan <ArrowRight size={13}/></button></div></article></section>}

    {page === "Sync Center" && <section className="module-channel-grid">{channels.map((channel) => <article className="module-channel-card panel" key={channel.channel}><div className="module-channel-top"><span className="module-channel-mark">{channel.displayName.slice(0, 1)}</span><span className="module-status module-status-muted"><i/>Belum aktif</span></div><strong>{channel.displayName}</strong><p>{channel.note}</p><div className="module-channel-foot"><span>Pesanan · Produk · Stok · Chat</span><small>Periksa kapabilitas setelah akses tersedia</small></div></article>)}</section>}

    {page === "Pengaturan" && <section className="module-settings-grid">{info.rows.map((row, index) => <button className="module-setting-card panel" key={row.id} onClick={() => notify(`${row.title}: ${row.meta}.`)}><span className={`module-setting-icon module-tone-${index}`}><Settings2 size={17}/></span><span className="module-setting-copy"><strong>{row.title}</strong><small>{row.detail}</small><em>{row.tag}</em></span><ArrowRight size={15}/></button>)}</section>}

    <section className="module-table-panel panel">
      <div className="module-tabs" role="tablist" aria-label={`${info.title} tampilan`}>{tabOptions[page].map((name) => <button role="tab" aria-selected={tab === name} key={name} className={tab === name ? "module-tab-active" : ""} onClick={() => setTab(name)}>{name}</button>)}<span className="module-tabs-spacer"/><button className="button-secondary module-tab-action" onClick={handleAction}><Download size={14}/>{page === "Barcode & Label" ? "Pratinjau cetak" : page === "CS Analytics" ? "Ekspor" : page === "Sync Center" ? "Periksa status" : "Aksi"}<ChevronDown size={13}/></button></div>
      <div className="module-list-header"><div><div className="module-list-kicker">{page === "Produk & SKU" ? "KATALOG WORKSPACE" : page === "Barcode & Label" ? tab.toUpperCase() : page === "Sync Center" ? "STATUS PROVIDER" : page === "Pengaturan" ? "PREFERENSI WORKSPACE" : "ALUR KERJA"}</div><h2>{page === "Produk & SKU" ? "Daftar produk" : page === "Barcode & Label" ? tab === "Registry" ? "Registry barcode" : tab === "Buat label" ? "Pratinjau label" : "Riwayat cetak" : page === "Stock Opname" ? "Sesi stock opname" : page === "Picking & Packing" ? "Antrean pesanan" : page === "CS Analytics" ? "Rincian analitik" : page === "Sync Center" ? "Kesiapan kanal" : "Ringkasan pengaturan"}</h2><p>{page === "Produk & SKU" ? "Data contoh ini hanya untuk menggambarkan struktur katalog dan pemetaan SKU." : page === "Sync Center" ? "Status kapabilitas akan ditampilkan setelah diverifikasi berdasarkan dokumentasi provider." : "Contoh komponen dan status untuk memperjelas rancangan menu."}</p></div><div className="module-list-tools"><label className="search-inline"><Search size={14}/><input aria-label="Cari" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={page === "Produk & SKU" ? "Cari nama produk atau SKU" : "Cari dalam halaman"}/></label><button className="button-secondary" onClick={() => notify("Filter tambahan belum diterapkan di pratinjau UI.")}><Filter size={14}/>Filter</button></div></div>
      <div className="module-row-list">{filteredRows.map((row) => <RowCard key={row.id} row={row} onOpen={() => notify(`${row.title}: detail masih dalam pratinjau UI.`)}/>)}{filteredRows.length === 0 && <div className="module-empty"><span><Search size={18}/></span><strong>{query ? "Tidak ada hasil" : "Belum ada data pada tab ini"}</strong><small>{query ? "Coba kata kunci lain." : "Tampilan siap diisi setelah alur dan sumber data dikonfirmasi."}</small></div>}</div>
      <div className="module-table-foot"><span>{filteredRows.length} item contoh · Mode pratinjau</span><button className="text-link" onClick={() => notify("Ekspor tidak aktif pada data demo.")}><FileText size={14}/> Ekspor</button></div>
    </section>

    <div className="module-next-steps"><CircleAlert size={15}/><span>{page === "Barcode & Label" || page === "Stock Opname" || page === "Picking & Packing" ? "Alur gudang ini masih rancangan UI di luar fungsi inventaris MVP yang aktif." : "Integrasi marketplace belum aktif; tidak ada data live maupun tindakan eksternal pada layar ini."}</span><button onClick={() => notify("Catatan rancangan siap dibahas dengan mentor atau pemilik produk.")}><Clock3 size={14}/> Catatan rancangan</button></div>
  </>;
}
