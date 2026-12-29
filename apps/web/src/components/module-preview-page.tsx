"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Activity, ArrowRight,
  ChevronDown, CircleAlert, Clock3, Download, FileText, Filter, Layers3,
  Package, PackageCheck, Plus, Search, ShieldCheck,
  ShoppingBag, Truck, Warehouse,
} from "lucide-react";
import { products } from "@/lib/demo-data";
import { PAGE_CONFIG } from "@/lib/app-ui-config";

type ModulePage = "Produk & SKU" | "Stock Opname" | "Picking & Packing";
type Notice = (message: string) => void;
type Row = { id: string; title: string; detail: string; tag: string; tone: "good" | "warn" | "muted" | "blue"; meta: string; image?: string };

const productRows: Row[] = products.map((product) => ({
  id: product.sku, title: product.name, detail: `${product.sku} · ${product.variant}`,
  tag: product.kind === "Elektronik" ? "Produk fisik" : "Produk digital", tone: product.kind === "Elektronik" ? "blue" : "good",
  meta: `${product.category} · Data katalog contoh`, image: product.image,
}));

const pageData: Record<Exclude<ModulePage, "Produk & SKU">, { eyebrow: string; title: string; description: string; action: string; stats: [string, string, string][]; rows: Row[] }> = {
  "Stock Opname": {
    eyebrow: "OPERASIONAL GUDANG", title: "Stok Opname", description: "Rancangan alur hitung stok, tinjau selisih, dan persetujuan perubahan inventaris.", action: "Buat sesi demo",
    stats: [["Sesi berjalan", "0", "Belum ada sesi nyata"], ["Perlu ditinjau", "0", "Menunggu data"], ["SKU katalog", String(products.length), "Data demo"], ["Gudang", "1 logis", "Sesuai batas MVP"]],
    rows: [{ id: "DEMO-OPN-01", title: "Contoh sesi hitung stok", detail: "Gudang utama · hanya tampilan", tag: "Contoh alur", tone: "blue", meta: "Belum dibuat atau disimpan" }],
  },
  "Picking & Packing": {
    eyebrow: "OPERASIONAL GUDANG", title: "Pengambilan & Pengemasan", description: "Pratinjau antrean pengambilan dan pengepakan berdasarkan pesanan contoh.", action: "Lihat alur pengambilan",
    stats: [["Antrean contoh", "3", "Data simulasi"], ["Sedang diproses", "1", "Tidak tersimpan"], ["Siap dikemas", "1", "Contoh alur"], ["Selesai", "1", "Contoh alur"]],
    rows: [
      { id: "DEMO-PICK-021", title: "Pesanan #IP-284190", detail: "Shopee · Nadya Putri · 2 item", tag: "Menunggu", tone: "warn", meta: "Belum ada aksi gudang" },
      { id: "DEMO-PICK-018", title: "Pesanan #IP-284185", detail: "Tokopedia · Dewi Anggraini · 3 item", tag: "Dalam contoh proses", tone: "blue", meta: "Progres simulasi 1 dari 3" },
      { id: "DEMO-PICK-014", title: "Pesanan #IP-284179", detail: "Blibli · Andi Saputra · 1 item", tag: "Contoh selesai", tone: "good", meta: "Tidak mengubah status pesanan" },
    ],
  },
};

const tabLabels: Record<string, string> = {
  "Menunggu review": "Menunggu tinjauan",
  "Dalam proses": "Sedang diproses",
};
const tabOptions: Record<ModulePage, string[]> = {
  "Produk & SKU": ["Semua", "Elektronik", "Digital", "Terpetakan", "Perlu ditinjau"],
  "Stock Opname": ["Semua sesi", "Berjalan", "Menunggu review"],
  "Picking & Packing": ["Semua", "Menunggu", "Dalam proses", "Selesai"],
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
  const info = isProducts ? { eyebrow: "PERDAGANGAN · KATALOG", title: "Produk & SKU", description: "Katalog contoh elektronik dan produk digital beserta SKU, varian, dan kategori produk. Saldo stok tersedia di menu Inventory.", action: "Tambah produk", stats: [["Master SKU", String(products.length), "Katalog contoh"], ["Kategori produk", String(new Set(products.map((item) => item.category)).size), "Kategori dalam katalog contoh"], ["Elektronik", String(products.filter((item) => item.kind === "Elektronik").length), "Produk fisik"], ["Produk digital", String(products.filter((item) => item.kind === "Digital").length), "Kuota kode/lisensi demo"]] as [string, string, string][], rows: productRows } : pageData[page];
  const currentRows = info.rows;
  const filteredRows = currentRows.filter((row) => {
    const matchesQuery = `${row.id} ${row.title} ${row.detail} ${row.tag}`.toLocaleLowerCase().includes(query.toLocaleLowerCase());
    const matchesTab = ["Semua", "Semua sesi"].includes(tab)
      || (page === "Picking & Packing" && tab === "Dalam proses" && row.tag === "Dalam contoh proses")
      || row.tag.toLocaleLowerCase().includes(tab.toLocaleLowerCase())
      || row.title.toLocaleLowerCase().includes(tab.toLocaleLowerCase())
      || row.meta.toLocaleLowerCase().includes(tab.toLocaleLowerCase());
    return matchesQuery && matchesTab;
  });

  const handleAction = () => {
    notify(`${info.action}: pratinjau UI saja, belum menyimpan atau mengubah data.`);
  };

  const titleIcon = page === "Picking & Packing" ? Truck : page === "Stock Opname" ? Warehouse : ShoppingBag;
  const TitleIcon = titleIcon;
  return <>
    <section className="module-page-heading"><div className="module-heading-icon"><TitleIcon size={21}/></div><div className="module-heading-copy"><div className="eyebrow">{info.eyebrow} <span>· PRATINJAU DEMO</span></div><h1>{info.title}<span className="heading-period">.</span></h1><p>{info.description}</p></div><button className="button-primary module-heading-action" onClick={handleAction}><Plus size={15}/>{info.action}</button></section>
    <div className="module-preview-note"><ShieldCheck size={16}/><span>Ini adalah tampilan demo untuk evaluasi alur. Data tidak berasal dari marketplace dan aksi tidak menyimpan, mencetak, mengirim, atau mengubah stok.</span><span className="module-demo-pill">{PAGE_CONFIG[page].mode === "preview" ? "PRATINJAU" : "DEMO"}</span></div>

    <section className="module-stat-grid">{info.stats.map(([label, value, detail], index) => <StatCard key={label} label={label} value={value} detail={detail} index={index}/>)}</section>

    <section className="module-table-panel panel">
      <div className="module-tabs" role="tablist" aria-label={`${info.title} tampilan`}>{tabOptions[page].map((name) => <button role="tab" aria-selected={tab === name} key={name} className={tab === name ? "module-tab-active" : ""} onClick={() => setTab(name)}>{tabLabels[name] ?? name}</button>)}<span className="module-tabs-spacer"/><button className="button-secondary module-tab-action" onClick={handleAction}><Download size={14}/>Aksi<ChevronDown size={13}/></button></div>
      <div className="module-list-header"><div><div className="module-list-kicker">{page === "Produk & SKU" ? "KATALOG WORKSPACE" : "ALUR KERJA"}</div><h2>{page === "Produk & SKU" ? "Daftar produk" : page === "Stock Opname" ? "Sesi stok opname" : "Antrean pesanan"}</h2><p>{page === "Produk & SKU" ? "Data contoh ini hanya untuk menggambarkan struktur katalog dan pemetaan SKU." : "Contoh komponen dan status untuk memperjelas rancangan menu."}</p></div><div className="module-list-tools"><label className="search-inline"><Search size={14}/><input aria-label="Cari" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={page === "Produk & SKU" ? "Cari nama produk atau SKU" : "Cari dalam halaman"}/></label><button className="button-secondary" onClick={() => notify("Filter tambahan belum diterapkan di pratinjau UI.")}><Filter size={14}/>Filter</button></div></div>
      <div className="module-row-list">{filteredRows.map((row) => <RowCard key={row.id} row={row} onOpen={() => notify(`${row.title}: detail masih dalam pratinjau UI.`)}/>)}{filteredRows.length === 0 && <div className="module-empty"><span><Search size={18}/></span><strong>{query ? "Tidak ada hasil" : "Belum ada data pada tab ini"}</strong><small>{query ? "Coba kata kunci lain." : "Tampilan siap diisi setelah alur dan sumber data dikonfirmasi."}</small></div>}</div>
      <div className="module-table-foot"><span>{filteredRows.length} item contoh · Mode pratinjau</span><button className="text-link" onClick={() => notify("Ekspor tidak aktif pada data demo.")}><FileText size={14}/> Ekspor</button></div>
    </section>

    <div className="module-next-steps"><CircleAlert size={15}/><span>{page === "Stock Opname" || page === "Picking & Packing" ? "Alur gudang ini masih rancangan UI di luar fungsi inventaris MVP yang aktif." : "Katalog pada halaman ini adalah data contoh; perubahan belum tersimpan ke workspace."}</span><button onClick={() => notify("Catatan rancangan siap dibahas dengan mentor atau pemilik produk.")}><Clock3 size={14}/> Catatan rancangan</button></div>
  </>;
}
