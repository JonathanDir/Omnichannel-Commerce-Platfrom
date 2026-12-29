"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Barcode, Boxes, Copy, Info, Package, Search } from "lucide-react";
import { demoBarcodeAliases, products } from "@/lib/demo-data";
import { BarcodeIllustration } from "./barcode-illustration";

type Filter = "Semua SKU" | "Ada kode demo" | "Belum ada kode";
const aliasesBySku = Object.fromEntries(Object.entries(demoBarcodeAliases).map(([code, sku]) => [sku, code]));
const records = products.map((product) => ({ ...product, code: aliasesBySku[product.sku] ?? null }));

export function BarcodeRegistryPage({ notify, onOpenInventory }: { notify: (message: string) => void; onOpenInventory: () => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("Semua SKU");
  const [selectedSku, setSelectedSku] = useState(records[0]?.sku ?? "");
  const selected = records.find((item) => item.sku === selectedSku) ?? records[0];
  const visible = useMemo(() => records.filter((item) => {
    const match = (item.sku + " " + item.name + " " + item.variant + " " + (item.code ?? "")).toLocaleLowerCase().includes(query.toLocaleLowerCase());
    return match && (filter === "Semua SKU" || (filter === "Ada kode demo" ? Boolean(item.code) : !item.code));
  }), [filter, query]);
  const demoCount = records.filter((item) => item.code).length;

  async function copyValue(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); notify(label + " berhasil disalin."); }
    catch { notify("Clipboard tidak tersedia. Pilih dan salin teks secara manual."); }
  }

  return <section className="barcode-registry-page">
    <header className="page-heading"><div><div className="eyebrow">OPERASIONAL GUDANG</div><h1>Barcode &amp; Label<span className="heading-period">.</span></h1><p>Lihat pemetaan kode contoh ke Master SKU dan detail produk.</p></div><span className="source-pill">PRATINJAU DATA DEMO</span></header>
    <div className="barcode-demo-note"><Info size={17}/><span><strong>Registry barcode belum tersedia di database.</strong> Kode bernomor di halaman ini adalah alias lokal untuk contoh lookup, bukan barcode resmi atau kode yang sudah bisa dipindai. Nomor resi pengiriman dikelola pada data pesanan dan belum diterima dari kanal live.</span></div>
    <div className="barcode-summary-grid"><article className="panel"><span><Boxes size={18}/></span><div><small>SKU katalog contoh</small><strong>{records.length}</strong></div></article><article className="panel"><span><Barcode size={18}/></span><div><small>Alias barcode demo</small><strong>{demoCount}</strong></div></article><article className="panel"><span><Package size={18}/></span><div><small>Belum ada alias</small><strong>{records.length - demoCount}</strong></div></article><article className="panel"><span><Info size={18}/></span><div><small>Status registry</small><strong className="barcode-summary-text">Pratinjau lokal</strong></div></article></div>
    <div className="barcode-registry-layout">
      <section className="panel barcode-list-panel"><div className="panel-header"><div><h2>Daftar kode produk</h2><p>Data dibentuk dari katalog demo yang sudah tersedia.</p></div></div>
        <div className="barcode-controls"><label className="search-inline"><Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari SKU, produk, atau kode"/></label><div className="barcode-filter" role="tablist" aria-label="Filter kode produk">{(["Semua SKU", "Ada kode demo", "Belum ada kode"] as const).map((item) => <button key={item} role="tab" aria-selected={filter === item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div></div>
        <div className="table-scroll"><table className="orders-table barcode-registry-table"><thead><tr><th>KODE DEMO</th><th>PRODUK &amp; SKU</th><th>VARIAN</th><th>STATUS</th></tr></thead><tbody>{visible.map((item) => <tr key={item.sku} className={selected?.sku === item.sku ? "is-selected" : ""} onClick={() => setSelectedSku(item.sku)}><td>{item.code ? <><BarcodeIllustration code={item.code} className="barcode-mini"/><code>{item.code}</code></> : <span className="barcode-not-set">Belum tersedia</span>}</td><td><span className="product-name-cell"><span className="product-thumb"><Image src={item.image} alt="" width={42} height={36}/></span><span><strong>{item.name}</strong><small>{item.sku}</small></span></span></td><td>{item.variant}</td><td><span className={"barcode-status " + (item.code ? "demo" : "missing")}>{item.code ? "Alias demo" : "Belum tersedia"}</span></td></tr>)}</tbody></table>{visible.length === 0 && <p className="table-empty">Tidak ada produk yang cocok.</p>}</div><div className="barcode-list-footer">Menampilkan {visible.length} dari {records.length} SKU katalog contoh.</div>
      </section>
      {selected && <aside className="panel barcode-detail-panel"><div className="barcode-detail-heading"><div><div className="eyebrow">DETAIL PRODUK</div><h2>{selected.name}</h2></div><span className={"barcode-status " + (selected.code ? "demo" : "missing")}>{selected.code ? "Alias demo" : "Belum tersedia"}</span></div>
        {selected.code ? <div className="barcode-preview"><BarcodeIllustration code={selected.code}/><code>{selected.code}</code><small>Ilustrasi visual saja · tidak dapat dipindai</small></div> : <div className="barcode-preview barcode-no-preview"><Barcode size={24}/><strong>Belum ada kode barcode</strong><small>Master SKU belum memiliki alias barcode pada data contoh.</small></div>}
        <dl className="barcode-detail-list"><div><dt>Master SKU</dt><dd>{selected.sku}</dd></div><div><dt>Varian</dt><dd>{selected.variant}</dd></div><div><dt>Kategori</dt><dd>{selected.category}</dd></div><div><dt>Jenis produk</dt><dd>{selected.kind}</dd></div><div><dt>Gudang</dt><dd>Gudang utama · lokasi logis</dd></div><div><dt>Nomor resi</dt><dd>Dikelola melalui data pesanan</dd></div></dl>
        <section className="barcode-actions"><h3>Aksi cepat</h3><button className="button-secondary" onClick={() => void copyValue(selected.sku, "Master SKU")}><Copy size={15}/> Salin Master SKU</button><button className="button-secondary" disabled={!selected.code} onClick={() => selected.code && void copyValue(selected.code, "Kode alias demo")}><Barcode size={15}/> Salin kode alias demo</button><button className="button-secondary" onClick={onOpenInventory}><Boxes size={15}/> Lihat stok di Inventory</button></section>
      </aside>}
    </div>
  </section>;
}
