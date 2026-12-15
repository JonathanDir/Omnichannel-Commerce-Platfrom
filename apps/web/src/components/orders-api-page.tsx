"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Search, SlidersHorizontal } from "lucide-react";
import { channels, orders as demoOrders, type ChannelId } from "@/lib/demo-data";

type OrderRow = { id: string; customer: string; channel: ChannelId; status: "paid" | "processing" | "shipped" | "cancelled"; total: number; placedAt: string; itemCount: number };
const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const channelMap: Record<string, ChannelId> = { SHOPEE: "shopee", TOKOPEDIA: "tokopedia", TIKTOK_SHOP: "tiktok_shop", BLIBLI: "blibli" };
const statusLabel: Record<OrderRow["status"], string> = { paid: "Dibayar", processing: "Diproses", shipped: "Dikirim", cancelled: "Dibatalkan" };
const rupiah = (amount: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);

export function OrdersApiPage({ notify }: { notify: (message: string) => void }) {
  const [rows, setRows] = useState<OrderRow[]>(demoOrders);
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
        const result = await response.json() as { data: Array<{ externalId: string; customer: string; status: string; total: number; itemCount: number; placedAt: string; store: { channel: string } }> };
        if (!alive) return;
        setAuthenticated(true);
        setRows(result.data.map((order) => ({ id: order.externalId, customer: order.customer, status: order.status.toLowerCase() as OrderRow["status"], total: Number(order.total), itemCount: order.itemCount, placedAt: order.placedAt, channel: channelMap[order.store.channel] ?? "shopee" })));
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
    <div className="orders-panel panel standalone-panel"><div className="panel-header"><div><h2>Semua pesanan</h2><p>{authenticated ? "Data dari workspace" : "Data contoh · referensi 8–14 Desember 2026"}</p></div><button className="button-secondary" onClick={() => notify("Ekspor pesanan mengikuti menu Laporan dan Notifikasi.")}><Download size={15}/> Ekspor</button></div>
      <div className="filter-row order-filter-tools"><div className="filter-pills">{(["all", "shopee", "tokopedia", "tiktok_shop", "blibli"] as const).map((item) => <button key={item} className={channel === item ? "filter-active" : ""} onClick={() => setChannel(item)}>{item === "all" ? "Semua kanal" : channels.find((entry) => entry.channel === item)?.displayName}</button>)}</div><label className="search-inline"><Search size={14}/><input aria-label="Cari pesanan" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari ID atau pelanggan"/></label><select className="order-status-filter" aria-label="Filter status pesanan" value={status} onChange={(event) => setStatus(event.target.value as OrderRow["status"] | "all")}><option value="all">Semua status</option><option value="paid">Dibayar</option><option value="processing">Diproses</option><option value="shipped">Dikirim</option><option value="cancelled">Dibatalkan</option></select></div>
      <div className="table-scroll"><table className="orders-table"><thead><tr><th>ID PESANAN</th><th>PELANGGAN</th><th>KANAL</th><th>WAKTU</th><th>TOTAL</th><th>STATUS</th><th>ITEM</th></tr></thead><tbody>{visible.map((order) => <tr key={order.id}><td><strong>{order.id}</strong></td><td>{order.customer}</td><td>{channels.find((item) => item.channel === order.channel)?.displayName}</td><td>{new Date(order.placedAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</td><td><strong>{rupiah(order.total)}</strong></td><td><span className={`order-status status-${order.status}`}>{statusLabel[order.status]}</span></td><td>{order.itemCount}</td></tr>)}</tbody></table>{loading && <p className="table-empty">Memuat pesanan…</p>}{!loading && visible.length === 0 && <p className="table-empty">Belum ada pesanan untuk filter ini.</p>}</div>
    </div>
  </>;
}
