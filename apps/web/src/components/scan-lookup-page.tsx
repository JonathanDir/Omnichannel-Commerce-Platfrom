"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, Barcode, CalendarDays, CheckCircle2, Download, Eye, Info, Search, ShieldCheck, Warehouse } from "lucide-react";
import { products as demoProducts } from "@/lib/demo-data";

type Product = { id: string; sku: string; name: string; variant: string | null; category?: string; kind?: string; image?: string; onHand: number; reserved: number; buffer: number; available: number; listingCount: number };
type ScanHistory = { id: string; code: string; sku: string; product: string; variant: string; available: number; unit: string; scannedAt: string };
const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const demoInventory: Product[] = demoProducts.map((item, index) => ({ ...item, id: `demo-${index}`, available: item.onHand - item.reserved - item.buffer, listingCount: item.listings }));
const images = Object.fromEntries(demoProducts.map((item) => [item.sku, item.image]));
const demoBarcodeAliases: Record<string, string> = {
  "8997234560012": "IPT-KBL-002",
  "8997234560013": "IPT-HUB-014",
  "8997234560014": "IPT-MSE-008",
  "8997234560015": "IPT-STD-021",
};
const number = (value: number) => new Intl.NumberFormat("id-ID").format(value);

export function ScanLookupPage({ notify }: { notify: (message: string) => void }) {
  const [items, setItems] = useState<Product[]>(demoInventory);
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("8997234560012");
  const [searched, setSearched] = useState(true);
  const [history, setHistory] = useState<ScanHistory[]>([]);
  const [searchText, setSearchText] = useState("");
  const [filter, setFilter] = useState("7 Hari Terakhir");
  const selected = useMemo(() => {
    const normalized = query.trim().toLocaleUpperCase("en-US");
    const resolvedSku = !authenticated ? demoBarcodeAliases[normalized] ?? normalized : normalized;
    return items.find((item) => item.sku.toLocaleUpperCase("en-US") === resolvedSku) ?? null;
  }, [authenticated, items, query]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const session = await fetch(`${apiBase}/api/v1/auth/me`, { credentials: "include", cache: "no-store" });
        if (!session.ok) return;
        const response = await fetch(`${apiBase}/api/v1/inventory/products`, { credentials: "include", cache: "no-store" });
        if (!response.ok) throw new Error("Inventaris workspace belum dapat dimuat.");
        const result = await response.json() as { data: Product[] };
        if (active) { setItems(result.data); setAuthenticated(true); setQuery("IPT-KBL-002"); }
      } catch { if (active) setLoadError("Inventaris workspace tidak dapat dimuat; halaman memakai data demo."); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, []);

  const visibleHistory = useMemo(() => history.filter((item) => `${item.code} ${item.sku} ${item.product}`.toLocaleLowerCase().includes(searchText.toLocaleLowerCase())), [history, searchText]);

  function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = query.trim();
    if (!code) { setSearched(false); return; }
    setSearched(true);
    const normalized = code.toLocaleUpperCase("en-US");
    const resolvedSku = !authenticated ? demoBarcodeAliases[normalized] ?? normalized : normalized;
    const found = items.find((item) => item.sku.toLocaleUpperCase("en-US") === resolvedSku);
    if (!found) { notify("Kode tidak cocok dengan Master SKU yang tersedia."); return; }
    setHistory((current) => [{ id: `${Date.now()}-${current.length}`, code, sku: found.sku, product: found.name, variant: found.variant ?? "Varian utama", available: found.available, unit: found.kind === "Digital" ? "kode" : "unit", scannedAt: new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) }, ...current].slice(0, 20));
  }

  const product = searched ? selected : null;
  return <>
    <div className="scan-breadcrumb"><span>Warehouse Management</span><ArrowRight size={13}/><strong>Warehouse Scan</strong></div>
    <div className="scan-page-title"><span className="scan-title-icon"><Barcode size={25}/></span><div><div className="eyebrow">WAREHOUSE MANAGEMENT · PRATINJAU</div><h1>Pencarian Cepat dengan Scan</h1><p>Scan atau masukkan SKU untuk melihat detail produk dan informasi stok dari inventaris.</p></div><span className="source-pill">{authenticated ? "WORKSPACE DATA" : "DATA DEMO"}</span></div>
    <div className="scan-notice"><ShieldCheck size={16}/><span><strong>Mode lookup.</strong> Pemindaian hanya mencari produk dan tidak mengubah stok atau mengirim data ke marketplace.</span><span className="scan-notice-separator">·</span><span>{authenticated ? "Workspace cocokkan Master SKU; alias barcode belum tersambung." : "Data demo menyediakan beberapa contoh alias barcode."}</span></div>
    {loadError && <div className="inbox-notice"><Info size={15}/><span>{loadError}</span></div>}
    <div className="scan-results-layout">
      <section className="scan-primary-column">
        <form className="scan-search-panel panel" onSubmit={lookup}><div className="scan-section-title"><h2>Scan Barcode / Masukkan Kode</h2><span className="source-pill">SKU SAAT INI</span></div><div className="scan-search-row"><div className="scan-search-input"><Barcode size={19}/><input aria-label="Masukkan SKU atau barcode" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} placeholder="Masukkan SKU / barcode" autoComplete="off"/><button type="button" className="scan-clear" aria-label="Hapus kode" onClick={() => { setQuery(""); setSearched(false); }}>×</button></div><button type="submit" className="button-primary scan-submit"><Search size={16}/> Scan / Cari</button></div><p className="scan-helper"><Info size={14}/> Arahkan scanner USB ke kolom, atau ketik SKU secara manual, lalu tekan tombol Scan.</p></form>
        <section className="scan-kpis" aria-label="Ringkasan stok produk">{[
          { title: product?.kind === "Digital" ? "Kode tersedia" : "Stok tersedia", value: product ? `${number(product.available)} ${product.kind === "Digital" ? "kode" : "unit"}` : "—", tone: "blue", icon: <Warehouse size={18}/> },
          { title: product?.kind === "Digital" ? "Kode reservasi" : "Stok reservasi", value: product ? `${number(product.reserved)} ${product.kind === "Digital" ? "kode" : "unit"}` : "—", tone: "amber", icon: <Barcode size={18}/> },
          { title: "Stok Alokasi", value: "Belum tersedia", tone: "violet", icon: <ArrowRight size={18}/> },
          { title: product?.kind === "Digital" ? "Total kode" : "Total stok", value: product ? `${number(product.onHand)} ${product.kind === "Digital" ? "kode" : "unit"}` : "—", tone: "green", icon: <ShieldCheck size={18}/> },
        ].map((metric) => <article className="scan-kpi panel" key={metric.title}><span className={`scan-kpi-icon scan-kpi-${metric.tone}`}>{metric.icon}</span><div><small>{metric.title}</small><strong>{metric.value}</strong></div></article>)}</section>
        <section className="scan-history-panel panel"><div className="scan-history-header"><div><h2>Riwayat Pencarian Scan</h2><p>Aktivitas lookup hanya tersimpan selama halaman ini dibuka.</p></div><div className="scan-history-tools"><label className="scan-select"><CalendarDays size={14}/><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>7 Hari Terakhir</option><option>Hari Ini</option><option>30 Hari Terakhir</option></select></label><label className="scan-select"><Warehouse size={14}/><select aria-label="Filter gudang"><option>Gudang Utama</option></select></label><button className="button-secondary scan-export" onClick={() => notify("Ekspor riwayat belum tersedia pada mode pratinjau.")}><Download size={14}/> Ekspor</button></div></div>
          <label className="scan-history-search"><Search size={14}/><input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Cari barcode, SKU, atau produk"/></label>
          <div className="table-scroll"><table className="orders-table scan-history-table"><thead><tr><th>NO.</th><th>WAKTU SCAN</th><th>BARCODE / SKU</th><th>PRODUK (SKU)</th><th>VARIAN</th><th>GUDANG / SUMBER</th><th>KETERSEDIAAN</th><th>AKSI</th></tr></thead><tbody>{visibleHistory.map((entry, index) => <tr key={entry.id}><td>{index + 1}</td><td>{entry.scannedAt}</td><td><code>{entry.code}</code></td><td><strong>{entry.product}</strong><small className="scan-history-sku">{entry.sku}</small></td><td>{entry.variant}</td><td>{entry.unit === "kode" ? "Katalog kode demo" : "Gudang Utama"}</td><td><span className="scan-stock-badge">{number(entry.available)} {entry.unit}</span></td><td><button className="scan-view-button" aria-label={`Lihat ${entry.sku}`} onClick={() => { setQuery(entry.sku); setSearched(true); }}><Eye size={15}/></button></td></tr>)}</tbody></table>{visibleHistory.length === 0 && <div className="scan-history-empty"><span><Barcode size={18}/></span><strong>{loading ? "Memuat inventaris…" : history.length ? "Tidak ada hasil" : "Belum ada pencarian"}</strong><small>{history.length ? "Coba kode lain." : "Hasil scan akan tercatat sementara di tabel ini."}</small></div>}</div><div className="scan-history-foot"><span>{history.length ? `Menampilkan ${visibleHistory.length} dari ${history.length} pencarian sesi ini` : "Belum ada riwayat pada sesi ini"}</span><span>1 halaman</span></div>
        </section>
      </section>
      <aside className="scan-product-panel panel"><div className="scan-section-title"><div><h2>Detail Produk</h2><p>{product ? "Produk yang cocok dengan kode" : "Hasil lookup akan muncul di sini"}</p></div>{product && <span className="scan-active-badge"><CheckCircle2 size={13}/> Aktif</span>}</div>
        {product ? <><div className="scan-product-detail"><div className="scan-product-image"><Image src={product.image ?? images[product.sku.toUpperCase()] ?? "/brand/products/product-generic.svg"} alt="" width={108} height={100}/></div><div className="scan-product-copy"><strong>{product.name}</strong><dl><dt>SKU</dt><dd>{product.sku}</dd><dt>Varian</dt><dd>{product.variant ?? "Varian utama"}</dd><dt>Kategori</dt><dd>{product.category ?? "Belum diklasifikasikan"}</dd><dt>Jenis</dt><dd>{product.kind ?? "Belum ditetapkan"}</dd><dt>Satuan</dt><dd>{product.kind === "Digital" ? "Kode/lisensi" : "Unit"}</dd></dl></div></div><div className="scan-detail-location"><Warehouse size={16}/><span><small>{product.kind === "Digital" ? "Kontrol ketersediaan" : "Lokasi Gudang"}</small><strong>{product.kind === "Digital" ? "Kuota demo · bukan serial aktual" : "Gudang Utama"}</strong></span></div><div className="scan-code-note"><Barcode size={15}/><span>{authenticated ? <>Kode cocok dengan <strong>Master SKU</strong>. Registry alias barcode belum diaktifkan.</> : <>Kode cocok dengan <strong>SKU/alias barcode demo</strong>; pemetaan ini hanya contoh UI.</>}</span></div></> : <div className="scan-no-result"><span><Search size={22}/></span><strong>{searched ? "Produk belum ditemukan" : "Menunggu kode"}</strong><p>{searched ? `Kode “${query || "—"}” tidak cocok dengan SKU atau barcode demo di inventaris.` : "Masukkan kode SKU atau contoh barcode pada kolom scan untuk melihat detail produk."}</p></div>}
        <button className="button-secondary scan-detail-action" onClick={() => notify("Detail inventaris lengkap bisa dilihat di menu Inventory.")}><ArrowRight size={14}/> Buka Inventory</button>
      </aside>
    </div>
  </>;
}
