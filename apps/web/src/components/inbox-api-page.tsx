"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Activity, ArrowLeft, ArrowRight, MessageSquareText, Search, ShieldCheck, ShoppingBag, SlidersHorizontal, Sparkles } from "lucide-react";
import { channels, type ChannelId } from "@/lib/demo-data";

type Message = { id: string; direction: "INBOUND" | "OUTBOUND" | "INTERNAL_NOTE"; body: string; deliveryState: string; createdAt: string };
type Thread = { id: string; customer: string; channel: ChannelId; store: string; preview: string; status: string; unreadCount: number; updatedAt: string; assigneeId: string | null; assigneeName: string | null; messages: Message[] };
type Agent = { id: string; name: string; role: string };

const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const channelMap: Record<string, ChannelId> = { SHOPEE: "shopee", TOKOPEDIA: "tokopedia", TIKTOK_SHOP: "tiktok_shop", BLIBLI: "blibli" };
const initials = (name: string) => name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();

function ChannelTag({ channel }: { channel: ChannelId }) {
  const capability = channels.find((item) => item.channel === channel);
  return <span className={`thread-channel-tag channel-${channel}`}>{capability?.displayName ?? channel}</span>;
}

export function InboxApiPage({ notify }: { notify: (message: string) => void }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [reply, setReply] = useState("");
  const [search, setSearch] = useState("");
  const [threadFilter, setThreadFilter] = useState<"all" | "unreplied" | "assigned">("all");
  const [mobileConversation, setMobileConversation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [canAssign, setCanAssign] = useState(false);
  const selected = threads.find((thread) => thread.id === selectedId) ?? threads[0];
  const visibleThreads = useMemo(() => threads.filter((thread) => {
    const matchesSearch = `${thread.customer} ${thread.preview} ${thread.store}`.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = threadFilter === "all" || (threadFilter === "unreplied" && (thread.unreadCount > 0 || thread.status === "PENDING")) || (threadFilter === "assigned" && thread.assigneeId !== null);
    return matchesSearch && matchesFilter;
  }), [threads, search, threadFilter]);

  const loadThreads = useCallback(async () => {
    const response = await fetch(`${apiBase}/api/v1/inbox/conversations`, { credentials: "include", cache: "no-store" });
    if (!response.ok) throw new Error(response.status === 401 ? "Silakan masuk untuk melihat percakapan tersimpan." : "Percakapan belum dapat dimuat.");
    const payload = await response.json() as { data: Array<{ id: string; customer: string; preview: string; status: string; unreadCount: number; updatedAt: string; assigneeId: string | null; assignee: { name: string } | null; store: { channel: string; displayName: string }; messages: Message[] }> };
    const rows = payload.data.map((item) => ({ id: item.id, customer: item.customer, preview: item.preview, status: item.status, unreadCount: item.unreadCount, updatedAt: item.updatedAt, assigneeId: item.assigneeId, assigneeName: item.assignee?.name ?? null, store: item.store.displayName, channel: channelMap[item.store.channel] ?? "shopee", messages: item.messages }));
    setThreads(rows);
    setSelectedId((current) => rows.some((thread) => thread.id === current) ? current : rows[0]?.id ?? "");
  }, []);

  useEffect(() => {
    let alive = true;
    async function initialize() {
      try {
        const session = await fetch(`${apiBase}/api/v1/auth/me`, { credentials: "include", cache: "no-store" });
        if (!session.ok) { if (alive) setAuthenticated(false); return; }
        const sessionInfo = await session.json() as { user: { role: string } };
        if (alive) { setAuthenticated(true); setCanAssign(["owner", "admin", "manager", "cs_supervisor"].includes(sessionInfo.user.role)); }
        if (["owner", "admin", "manager", "cs_supervisor"].includes(sessionInfo.user.role)) {
          const agentResponse = await fetch(`${apiBase}/api/v1/inbox/agents`, { credentials: "include", cache: "no-store" });
          if (agentResponse.ok) { const agentResult = await agentResponse.json() as { data: Agent[] }; if (alive) setAgents(agentResult.data); }
        }
        await loadThreads();
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : "Percakapan belum dapat dimuat.");
      } finally { if (alive) setLoading(false); }
    }
    void initialize();
    return () => { alive = false; };
  }, [loadThreads]);

  const refresh = useCallback(async () => {
    try { await loadThreads(); setError(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Gagal memperbarui inbox."); }
  }, [loadThreads]);

  useEffect(() => {
    if (!authenticated) return;
    const timer = window.setInterval(() => { void refresh(); }, 15000);
    return () => window.clearInterval(timer);
  }, [authenticated, refresh]);

  async function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !reply.trim()) return;
    if (!authenticated) { notify("Balasan demo ini tidak disimpan dan tidak dikirim ke marketplace. Masuk untuk mencoba inbox tersimpan."); setReply(""); return; }
    try {
      const response = await fetch(`${apiBase}/api/v1/inbox/conversations/${encodeURIComponent(selected.id)}/replies`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: reply, idempotencyKey: crypto.randomUUID() }),
      });
      if (!response.ok) throw new Error(response.status === 403 ? "Akun ini tidak memiliki izin membalas." : "Balasan belum dapat disimpan.");
      const result = await response.json() as { deliveryState: string; message: Message };
      setThreads((current) => current.map((thread) => thread.id === selected.id ? { ...thread, preview: result.message.body, status: "PENDING", messages: [...thread.messages, result.message] } : thread));
      setReply("");
      notify("Balasan tersimpan di workspace sebagai LOCAL_ONLY; tidak dikirim ke marketplace.");
    } catch (cause) { notify(cause instanceof Error ? cause.message : "Balasan gagal disimpan."); }
  }

  async function updateConversation(path: "status" | "assignee", payload: { status: string } | { userId: string | null }) {
    if (!selected) return;
    const response = await fetch(`${apiBase}/api/v1/inbox/conversations/${encodeURIComponent(selected.id)}/${path}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    if (!response.ok) { notify("Perubahan percakapan tidak dapat disimpan."); return; }
    await refresh(); notify("Percakapan berhasil diperbarui.");
  }

  const heading = <div className="page-heading inbox-heading"><div><div className="eyebrow">LAYANAN PELANGGAN</div><h1>Unified inbox<span className="heading-period">.</span></h1><p>Kelola percakapan workspace; status kanal tetap terlihat jelas.</p></div><button className="button-secondary" onClick={() => void refresh()}><Activity size={15}/> Perbarui</button></div>;

  return <>
    {heading}
    <div className="inbox-notice"><ShieldCheck size={16}/><span><strong>{authenticated ? "Mode mock tersimpan." : "Mode pratinjau."}</strong> Balasan disimpan sebagai LOCAL_ONLY. Pesan tidak dikirim ke kanal marketplace.</span></div>
    {error && <div className="inbox-error" role="status">{error}</div>}
    {loading ? <div className="panel inbox-empty"><MessageSquareText size={20}/> Memeriksa sesi dan percakapan…</div> : authenticated && threads.length === 0 ? <div className="panel inbox-empty"><MessageSquareText size={20}/><strong>Belum ada percakapan.</strong><span>Jalankan seed demo lokal atau tunggu pesan masuk dari integrasi yang telah diverifikasi.</span></div> : !selected ? <div className="panel inbox-empty"><MessageSquareText size={20}/> Masuk untuk memuat percakapan yang tersimpan.</div> :
      <section className={`inbox-shell ${mobileConversation ? "mobile-show-conversation" : "mobile-show-list"}`}>
        <aside className="thread-list">
          <div className="thread-toolbar"><label className="thread-search"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari percakapan" /></label><button className="icon-button subtle-icon" aria-label="Perbarui inbox" onClick={() => void refresh()}><SlidersHorizontal size={16}/></button></div>
          <div className="thread-filters" role="tablist" aria-label="Filter percakapan"><button role="tab" className={`thread-tab ${threadFilter === "all" ? "thread-tab-active" : ""}`} aria-selected={threadFilter === "all"} onClick={() => setThreadFilter("all")}>Semua <span>{threads.length}</span></button><button role="tab" className={`thread-tab ${threadFilter === "unreplied" ? "thread-tab-active" : ""}`} aria-selected={threadFilter === "unreplied"} onClick={() => setThreadFilter("unreplied")}>Belum dibalas <span>{threads.filter((thread) => thread.unreadCount > 0 || thread.status === "PENDING").length}</span></button><button role="tab" className={`thread-tab ${threadFilter === "assigned" ? "thread-tab-active" : ""}`} aria-selected={threadFilter === "assigned"} onClick={() => setThreadFilter("assigned")}>Ditugaskan <span>{threads.filter((thread) => thread.assigneeId !== null).length}</span></button></div>
          {visibleThreads.map((thread) => <button key={thread.id} className={`thread-item ${selected.id === thread.id ? "thread-selected" : ""}`} onClick={() => { setSelectedId(thread.id); setMobileConversation(true); }}>
            <span className="thread-avatar">{initials(thread.customer)}</span><span className="thread-content"><span className="thread-topline"><strong>{thread.customer}</strong><small>{new Date(thread.updatedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</small></span><span className="thread-channel"><ChannelTag channel={thread.channel}/>{thread.store}</span><span className="thread-preview">{thread.preview}</span></span>{thread.unreadCount > 0 && <i className="unread-badge">{thread.unreadCount}</i>}
          </button>)}
        </aside>
        <div className="conversation">
          <div className="conversation-header"><button className="icon-button mobile-thread-back" aria-label="Kembali ke daftar" onClick={() => setMobileConversation(false)}><ArrowLeft size={17}/></button><span className="thread-avatar">{initials(selected.customer)}</span><div><strong>{selected.customer}</strong><small><ChannelTag channel={selected.channel}/> {selected.store}</small></div>{canAssign && <select className="inbox-select" aria-label="Status percakapan" value={selected.status} onChange={(event) => void updateConversation("status", { status: event.target.value })}><option value="OPEN">Terbuka</option><option value="PENDING">Menunggu</option><option value="RESOLVED">Selesai</option></select>}{canAssign && <select className="inbox-select assignee-select" aria-label="Petugas percakapan" value={selected.assigneeId ?? ""} onChange={(event) => void updateConversation("assignee", { userId: event.target.value || null })}><option value="">Belum ditugaskan</option>{agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}</select>}</div>
          <div className="conversation-body"><div className="date-divider"><span>Riwayat tersimpan</span></div>{selected.messages.map((item) => <div className={`message-bubble ${item.direction === "INBOUND" ? "customer-bubble" : "agent-bubble"}`} key={item.id}>{item.body}<small>{new Date(item.createdAt).toLocaleString("id-ID")} · {item.deliveryState}</small></div>)}</div>
          <div className="reply-composer"><div className="reply-warning">Mock saja · tidak mengirim pesan ke marketplace.</div><form onSubmit={submitReply}><textarea value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Tulis balasan untuk pelanggan…" rows={2}/><div className="composer-actions"><button type="button" className="text-link" onClick={() => setReply("Halo Kak, terima kasih sudah menghubungi kami. Kami bantu cek terlebih dahulu ya.")}><Sparkles size={14}/> Balasan cepat</button><button className="button-primary" type="submit" disabled={!reply.trim()}>Simpan balasan <ArrowRight size={14}/></button></div></form></div>
        </div>
        <aside className="customer-context"><div className="context-header"><strong>Ringkasan pelanggan</strong></div><div className="context-profile"><span className="context-avatar">{initials(selected.customer)}</span><strong>{selected.customer}</strong><small>Pelanggan di satu kanal</small></div><div className="context-section"><span className="context-label">INFORMASI KANAL</span><div className="context-info"><span>Kanal</span><strong>{channels.find((item) => item.channel === selected.channel)?.displayName}</strong></div><div className="context-info"><span>Toko</span><strong>{selected.store}</strong></div><div className="context-info"><span>Status</span><strong className="context-open">{selected.status}</strong></div><div className="context-info"><span>Petugas</span><strong>{selected.assigneeName ?? "Belum ditugaskan"}</strong></div></div><div className="context-tip"><ShoppingBag size={15}/> Identitas pelanggan tidak digabung lintas kanal.</div></aside>
      </section>}
  </>;
}
