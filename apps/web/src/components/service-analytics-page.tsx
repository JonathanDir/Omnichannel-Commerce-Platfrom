"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3, CheckCircle2, Clock3, MessageSquareText, RefreshCw, Users } from "lucide-react";

type Conversation = { id: string; status: string; unreadCount: number; assignee: { name: string } | null; store: { channel: string } };
const demoConversations: Conversation[] = [
  { id: "demo-cs-1", status: "PENDING", unreadCount: 1, assignee: { name: "Agen Demo A" }, store: { channel: "SHOPEE" } },
  { id: "demo-cs-2", status: "OPEN", unreadCount: 1, assignee: null, store: { channel: "TOKOPEDIA" } },
  { id: "demo-cs-3", status: "RESOLVED", unreadCount: 0, assignee: { name: "Agen Demo A" }, store: { channel: "TIKTOK_SHOP" } },
  { id: "demo-cs-4", status: "PENDING", unreadCount: 0, assignee: null, store: { channel: "BLIBLI" } },
];
type Tab = "Ringkasan" | "Beban agen";
const channelNames: Record<string, string> = { SHOPEE: "Shopee", TOKOPEDIA: "Tokopedia", TIKTOK_SHOP: "TikTok Shop", BLIBLI: "Blibli" };

export function ServiceAnalyticsPage() {
  const [rows, setRows] = useState<Conversation[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [demoMode, setDemoMode] = useState(false);
  const [tab, setTab] = useState<Tab>("Ringkasan");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true); setError("");
      try {
        const response = await fetch("/api/v1/inbox/conversations", { credentials: "include", cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Data percakapan belum dapat dimuat.");
        const result = await response.json() as { data: Conversation[] };
        setDemoMode(result.data.length === 0);
        setRows(result.data.length === 0 ? demoConversations : result.data);
      } catch (cause) {
        if (!controller.signal.aborted) { setRows(null); setError(cause instanceof Error ? cause.message : "Data belum tersedia."); }
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }
    void load();
    return () => controller.abort();
  }, [revision]);

  const summary = useMemo(() => {
    const data = rows ?? [];
    const channels = new Map<string, number>();
    const agents = new Map<string, { total: number; resolved: number }>();
    for (const row of data) {
      const channel = channelNames[row.store.channel] ?? row.store.channel;
      channels.set(channel, (channels.get(channel) ?? 0) + 1);
      const agent = row.assignee?.name ?? "Belum ditugaskan";
      const count = agents.get(agent) ?? { total: 0, resolved: 0 };
      count.total++; if (row.status === "RESOLVED") count.resolved++;
      agents.set(agent, count);
    }
    return { total: data.length, resolved: data.filter((row) => row.status === "RESOLVED").length,
      pending: data.filter((row) => row.status === "PENDING").length,
      unassigned: data.filter((row) => !row.assignee).length,
      channels: [...channels].sort((a, b) => b[1] - a[1]),
      agents: [...agents].sort((a, b) => b[1].total - a[1].total) };
  }, [rows]);
  const metrics = [
    { label: "Percakapan dimuat", value: summary.total, icon: MessageSquareText },
    { label: "Menunggu", value: summary.pending, icon: Clock3 },
    { label: "Selesai", value: summary.resolved, icon: CheckCircle2 },
    { label: "Belum ditugaskan", value: summary.unassigned, icon: Users },
  ];
  return <section className="service-workspace">
    <header className="page-heading"><div><div className="eyebrow">LAYANAN PELANGGAN</div><h1>Analitik Layanan Pelanggan<span className="heading-period">.</span></h1><p>Ringkasan percakapan tersimpan dan pembagian beban kerja agen.</p></div>
      <div className="service-heading-actions">{!loading && <span className="source-pill">{demoMode ? "DATA DEMO" : "DATA WORKSPACE"}</span>}<button className="button-secondary" onClick={() => setRevision((value) => value + 1)} disabled={loading}><RefreshCw size={15}/> Perbarui</button></div></header>
    {error && <p className="inbox-error" role="status">{error}</p>}
    <div className="service-metric-grid">{metrics.map(({ label, value, icon: Icon }) => <article className="panel service-metric" key={label}><span><Icon size={19}/></span><div><small>{label}</small><strong>{rows ? value : "—"}</strong></div></article>)}</div>
    <div className="service-tabs" role="tablist" aria-label="Analitik layanan">{(["Ringkasan", "Beban agen"] as Tab[]).map((item) => <button key={item} role="tab" aria-selected={tab === item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
    <div className="service-panels">
      {tab === "Ringkasan" ? <article className="panel service-panel"><div className="service-panel-title"><BarChart3 size={19}/><div><h2>Distribusi kanal</h2><p>Jumlah percakapan yang tersimpan per marketplace.</p></div></div>
        {loading ? <p>Memuat data…</p> : summary.channels.length ? summary.channels.map(([name, count]) => <div className="service-bar-row" key={name}><div><span>{name}</span><strong>{count}</strong></div><div className="service-track"><i style={{ width: (count / summary.total * 100) + "%" }}/></div></div>) : <p>Belum ada percakapan untuk dirangkum.</p>}
      </article> : <article className="panel service-panel"><div className="service-panel-title"><Users size={19}/><div><h2>Beban agen</h2><p>Pengelompokan berdasarkan petugas yang tercatat.</p></div></div>
        {loading ? <p>Memuat data…</p> : summary.agents.length ? <div className="service-table-wrap"><table className="service-table"><thead><tr><th>Petugas</th><th>Percakapan</th><th>Selesai</th></tr></thead><tbody>{summary.agents.map(([name, count]) => <tr key={name}><td>{name}</td><td>{count.total}</td><td>{count.resolved}</td></tr>)}</tbody></table></div> : <p>Belum ada data penugasan.</p>}
      </article>}
      <aside className="panel service-panel"><h2>{demoMode ? "Catatan data demo" : "Catatan data"}</h2><p>{demoMode ? "Angka berikut adalah contoh tampilan analitik, bukan percakapan tersimpan dan tidak mewakili performa agen sebenarnya." : "Angka dihitung dari percakapan yang tersedia di workspace."} Waktu respons dan pencapaian SLA belum ditampilkan karena memerlukan data waktu serta target layanan yang terkonfirmasi.</p></aside>
    </div>
  </section>;
}
