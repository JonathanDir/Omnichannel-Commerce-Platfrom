"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Download, Search, SlidersHorizontal } from "lucide-react";
import { channels, orders as demoOrders, products as demoProducts, type ChannelId } from "@/lib/demo-data";
import { getProductImage } from "@/lib/demo-product-images";

type ProductPreview = { sku: string; name: string };
type OrderRow = { id: string; customer: string; channel: ChannelId; status: "paid" | "processing" | "shipped" | "cancelled"; total: number; placedAt: string; itemCount: number; product?: ProductPreview };
type DemoCatalogItem = { id: string; sku: string; name: string; variant: string | null };
const apiBase = "";
const channelMap: Record<string, ChannelId> = { SHOPEE: "shopee", TOKOPEDIA: "tokopedia", TIKTOK_SHOP: "tiktok_shop", BLIBLI: "blibli" };
const statusLabel: Record<OrderRow["status"], string> = { paid: "Dibayar", processing: "Diproses", shipped: "Dikirim", cancelled: "Dibatalkan" };
const rupiah = (amount: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);

export function OrdersApiPage({ notify }: { notify: (message: string) => void }) {
  const [rows, setRows] = useState<OrderRow[]>(demoOrders.map((order, index) => ({ ...order, product: { sku: demoProducts[index % demoProducts.length].sku, name: demoProducts[index % demoProducts.length].name } })));
  const [demoCatalog, setDemoCatalog] = useState<DemoCatalogItem[]>([]);
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [channel, setChannel] = useState<ChannelId | "all">("all");
  const [status, setStatus] = useState<OrderRow["status"] | "all">("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const session = await fetch(`${apiBase}/api/v1/auth/me`, { credentials: "include", cache: "no-store" });
        if (!session.ok) return;
        const response = await fetch(`${apiBase}/api/v1/orders`, { credentials: "include", cache: "no-store" });
        if (!response.ok) throw new Error("Pesanan workspace belum dapat dimuat.");
        const result = await response.json() as { data: Array<{ externalId: string; customer: string; status: string; total: number; itemCount: number; placedAt: string; store: { channel: string }; lines?: Array<{ product: { masterSku: string; name: string } | null }> }> };
        if (!alive) return;
        setAuthenticated(true);
        setRows(result.data.map((order) => { const lineProduct = order.lines?.find((line) => line.product)?.product; return { id: order.externalId, customer: order.customer, status: order.status.toLowerCase() as OrderRow["status"], total: Number(order.total), itemCount: order.itemCount, placedAt: order.placedAt, channel: channelMap[order.store.channel] ?? "shopee", ...(lineProduct ? { product: { sku: lineProduct.masterSku, name: lineProduct.name } } : {}) }; }));
        const productsResponse = await fetch(`${apiBase}/api/v1/products`, { credentials: "include", cache: "no-store" });
        if (productsResponse.ok) {
          const productsResult = await productsResponse.json() as { data: Array<{ id: string; masterSku: string; name: string; variant: string | null }> };
          setDemoCatalog(productsResult.data.filter((item) => item.masterSku.startsWith("DEMO-")).map((item) => ({ id: item.id, sku: item.masterSku, name: item.name, variant: item.variant })));
        }
      } catch (cause) { if (alive) setError(cause instanceof Error ? cause.message : "Gagal memuat pesanan."); }
      finally { if (alive) setLoading(false); }
    }
    void load(); return () => { alive = false; };
  }, []);
  const visible = useMemo(() => rows.filter((row) => (channel === "all" || row.channel === channel) && (status === "all" || row.status === status) && `${row.id} ${row.customer} ${channels.find((entry) => entry.channel === row.channel)?.displayName ?? row.channel} ${statusLabel[row.status]}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())), [channel, rows, search, status]);

  return <>
    <div className="page-heading"><div><div className="eyebrow">OPERASIONAL</div><h1>Pesanan<span className="heading-period">.</span></h1><p>Pesanan lintas toko dalam satu tampilan.</p></div><button className="button-secondary" onClick={() => notify("Penyaringan dapat dilakukan dengan memilih kanal di bawah.")}><SlidersHorizontal size={15}/> Filter</button></div>
    {!authenticated && <div className="inbox-notice"><span><strong>Pratinjau demo.</strong> Masuk untuk menampilkan pesanan yang tersimpan di workspace.</span></div>}{error && <div className="inbox-error">{error}</div>}
    <div className="metric-strip"><div><span>Menunggu proses</span><strong>{rows.filter((row) => row.status === "paid").length}</strong></div><div><span>Diproses</span><strong>{rows.filter((row) => row.status === "processing").length}</strong></div><div><span>Dikirim</span><strong>{rows.filter((row) => row.status === "shipped").length}</strong></div><div><span>Dibatalkan</span><strong>{rows.filter((row) => row.status === "cancelled").length}</strong></div></div>
    <div className="orders-panel panel standalone-panel"><div className="panel-header"><div><h2>Semua pesanan</h2><p>{authenticated ? "Data dari workspace" : "Data contoh lokal"}</p></div><button className="button-secondary" onClick={() => notify("Ekspor pesanan mengikuti menu Laporan dan Notifikasi.")}><Download size={15}/> Ekspor</button></div>
      <div className="filter-row order-filter-tools"><div className="filter-pills">{(["all", "shopee", "tokopedia", "tiktok_shop", "blibli"] as const).map((item) => <button key={item} className={channel === item ? "filter-active" : ""} onClick={() => setChannel(item)}>{item === "all" ? "Semua kanal" : channels.find((entry) => entry.channel === item)?.displayName}</button>)}</div><label className="search-inline"><Search size={14}/><input aria-label="Cari pesanan" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari ID atau pelanggan"/></label><select className="order-status-filter" aria-label="Filter status pesanan" value={status} onChange={(event) => setStatus(event.target.value as OrderRow["status"] | "all")}><option value="all">Semua status</option><option value="paid">Dibayar</option><option value="processing">Diproses</option><option value="shipped">Dikirim</option><option value="cancelled">Dibatalkan</option></select></div>
      <div className="table-scroll"><table className="orders-table"><thead><tr><th>ID PESANAN</th><th>PELANGGAN</th><th>KANAL</th><th>WAKTU</th><th>TOTAL</th><th>STATUS</th><th>PRODUK</th><th>ITEM</th></tr></thead><tbody>{visible.map((order) => <tr key={order.id}><td><strong>{order.id}</strong></td><td>{order.customer}</td><td>{channels.find((item) => item.channel === order.channel)?.displayName}</td><td>{new Date(order.placedAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</td><td><strong>{rupiah(order.total)}</strong></td><td><span className={`order-status status-${order.status}`}>{statusLabel[order.status]}</span></td><td>{order.product ? <span className="order-product-preview"><Image src={getProductImage(order.product.sku)} alt="" width={42} height={36}/><span><strong>{order.product.name}</strong><small>{order.product.sku}</small></span></span> : "Rincian belum tersedia"}</td><td>{order.itemCount}</td></tr>)}</tbody></table>{loading && <p className="table-empty">Memuat pesanan…</p>}{!loading && visible.length === 0 && <p className="table-empty">Belum ada pesanan untuk filter ini.</p>}</div>
    </div>
    {authenticated && demoCatalog.length > 0 && <section className="panel orders-demo-catalog"><div className="panel-header"><div><h2>Katalog produk demo</h2><p>{demoCatalog.length} Master SKU contoh dari workspace; tidak dihitung sebagai pesanan dan belum memiliki listing kanal.</p></div><span className="source-pill">DATA DEMO</span></div><div className="orders-demo-grid">{demoCatalog.map((product) => <article className="orders-demo-product" key={product.id}><Image src={getProductImage(product.sku)} alt={product.name} width={64} height={52}/><div><strong>{product.name}</strong><small>{product.sku}</small><small>{product.variant ?? "Varian utama"}</small></div></article>)}</div></section>}
  </>;
}
