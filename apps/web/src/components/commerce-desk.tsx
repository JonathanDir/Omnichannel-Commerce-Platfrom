"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, Boxes, Check,
  ChevronDown, CircleHelp, Clock3, Download,
  Headset, LifeBuoy, Link2, Menu, MessageSquareText, MoreHorizontal,
  Search, ShieldCheck, ShoppingBag, SlidersHorizontal, History,
  Truck, X,
} from "lucide-react";
import { channels, demoReferenceDate, orders, products, type ChannelId } from "@/lib/demo-data";
import { COPYRIGHT_TEXT, INTEGRATION_SUMMARY, LANDING_PAGE_BY_ROLE, PAGE_CONFIG, PAGE_LABELS, ROLE_LABELS, ROLE_PAGE_ACCESS, type Page, getVisibleNavigation } from "@/lib/app-ui-config";
import { InboxApiPage } from "./inbox-api-page";
import { InventoryApiPage } from "./inventory-api-page";
import { OrdersApiPage } from "./orders-api-page";
import { TeamApiPage } from "./team-api-page";
import { ProfileApiPage } from "./profile-api-page";
import { LogoutButton } from "./logout-button";
import { ScanLookupPage } from "./scan-lookup-page";
import { ModulePreviewPage } from "./module-preview-page";
import { ServiceAnalyticsPage } from "./service-analytics-page";
import { WorkspaceSettingsPage } from "./workspace-settings-page";
import { SyncCenterPage } from "./sync-center-page";
import { BarcodeRegistryPage } from "./barcode-registry-page";

const channelColor: Record<ChannelId, string> = { shopee: "#ee4d2d", tokopedia: "#03ac0e", tiktok_shop: "#111827", blibli: "#0873ce" };
const rupiah = (amount: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);

function ChannelMark({ channel, small = false }: { channel: ChannelId; small?: boolean }) {
  const logo: Record<ChannelId, string> = {
    shopee: "/brand/channels/shopee.svg",
    tokopedia: "/brand/channels/tokopedia.png",
    tiktok_shop: "/brand/channels/tiktok-shop.svg",
    blibli: "/brand/channels/blibli.png",
  };
  const channelName = channels.find((item) => item.channel === channel)?.displayName ?? channel;
  return <span className={`channel-mark ${small ? "channel-mark-small" : ""}`} style={{ "--channel-color": channelColor[channel] } as React.CSSProperties} role="img" aria-label={channelName} title={channelName}><Image src={logo[channel]} alt="" width={30} height={30}/></span>;
}

export function CommerceDesk() {
  const router = useRouter();
  const [page, setPage] = useState<Page>("Dashboard");
  const [authReady, setAuthReady] = useState(false);
  const [range, setRange] = useState("Hari ini");
  const [channelFilter, setChannelFilter] = useState<ChannelId | "all">("all");
  const [mobileNav, setMobileNav] = useState(false);
  const [reportsSection, setReportsSection] = useState<"Laporan" | "Notifikasi">("Laporan");
  const [sidebarWidth, setSidebarWidth] = useState(256);
  useEffect(() => {
    let frame = 0;
    try {
      const saved = Number(window.localStorage.getItem("ipteknesia-sidebar-width"));
      if (saved >= 220 && saved <= 420) frame = window.requestAnimationFrame(() => setSidebarWidth(saved));
    } catch { /* Storage may be unavailable. */ }
    return () => { if (frame) window.cancelAnimationFrame(frame); };
  }, []);
  function updateSidebarWidth(width: number, remember = false) {
    const next = Math.round(Math.min(420, Math.max(220, width)));
    setSidebarWidth(next);
    if (remember) {
      try { window.localStorage.setItem("ipteknesia-sidebar-width", String(next)); } catch { /* Storage may be unavailable. */ }
    }
  }
  const [showHelp, setShowHelp] = useState(false);
  const [toast, setToast] = useState("");
  const [currentSession, setCurrentSession] = useState<{ user: { id: string; name: string; email: string; role: string }; workspace: { name: string; slug: string } } | null>(null);
  const visibleOrders = useMemo(() => channelFilter === "all" ? orders : orders.filter((order) => order.channel === channelFilter), [channelFilter]);
  const userInitials = currentSession?.user.role === "owner" ? "O" : currentSession?.user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() ?? "IP";
  const userRoleLabel = ROLE_LABELS[currentSession?.user.role ?? ""] ?? "Belum masuk";

  useEffect(() => {
    let active = true;
    const api = "";
    fetch(api + "/api/v1/auth/me", { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) { router.replace("/login"); return null; }
        return await response.json() as { user: { id: string; name: string; email: string; role: string }; workspace: { name: string; slug: string } };
      })
      .then((result) => {
        if (!active || !result) return;
        setCurrentSession(result);
        setPage(LANDING_PAGE_BY_ROLE[result.user.role] ?? "Profil");
      })
      .catch(() => { if (active) { setCurrentSession(null); router.replace("/login"); } })
      .finally(() => { if (active) setAuthReady(true); });
    return () => { active = false; };
  }, [router]);

  const allowedPages = useMemo(() => ROLE_PAGE_ACCESS[currentSession?.user.role ?? ""] ?? ["Profil"], [currentSession?.user.role]);
  const visibleNavGroups = useMemo(() => getVisibleNavigation(currentSession?.user.role ?? ""), [currentSession?.user.role]);

  useEffect(() => {
    const closeDrawerOnDesktop = () => {
      if (window.innerWidth > 760) setMobileNav(false);
    };
    window.addEventListener("resize", closeDrawerOnDesktop);
    return () => window.removeEventListener("resize", closeDrawerOnDesktop);
  }, []);

  useEffect(() => {
    if (!mobileNav) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNav(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileNav]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3000);
  }

  function navigateTo(target: Page, reportTab: "Laporan" | "Notifikasi" = "Laporan") {
    if (!allowedPages.includes(target)) { notify("Menu ini tidak tersedia untuk role akun Anda."); return; }
    setPage(target);
    if (target === "Laporan & Notifikasi") setReportsSection(reportTab);
    setMobileNav(false);
  }

  if (!authReady || !currentSession) return <main className="user-profile-page"><p className="table-empty">Memeriksa sesi akun workspace...</p></main>;

  return <div className="app-frame" style={{ "--sidebar-width": `${sidebarWidth}px` } as React.CSSProperties}>
    <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
      <div className="brand-row"><Image className="brand-logo" src="/brand/Logo-IPTEKNESIA-putih.png" alt="IPTEKNESIA" width={174} height={46} priority/><button className="icon-button sidebar-close" aria-label="Tutup menu" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <nav id="primary-navigation" className="main-nav" aria-label="Navigasi utama">{visibleNavGroups.map((group) => <div className="nav-group" key={group.title}><div className="side-label">{group.title}</div>{group.items.map(({ page: pageId, label, icon: Icon }) => <button key={pageId} className={`nav-link ${page === pageId ? "nav-link-active" : ""}`} aria-current={page === pageId ? "page" : undefined} title={label} onClick={() => navigateTo(pageId)}><Icon size={17}/><span>{label}</span></button>)}</div>)}</nav>
      <div className="sidebar-spacer"/>
      <div className="side-help"><div className="help-icon"><LifeBuoy size={17}/></div><strong>Butuh bantuan?</strong><span>Tim kami siap membantu.</span><button onClick={() => setShowHelp(true)}>Hubungi tim <ArrowRight size={14}/></button></div>
      <button className="profile-row" onClick={() => navigateTo("Profil")}><span className="profile-avatar">{userInitials}</span><span className="profile-copy"><strong>{currentSession?.user.role === "owner" ? "Owner" : currentSession?.user.name ?? "Akun workspace"}</strong><small>{currentSession?.user.role === "owner" ? "Pemilik workspace" : userRoleLabel}</small></span><MoreHorizontal size={18}/></button>
      <LogoutButton notify={notify} className="sidebar-logout"/>
    </aside>

    <div
      className="sidebar-resize-handle"
      role="separator"
      aria-label="Geser untuk mengubah lebar sidebar"
      aria-orientation="vertical"
      aria-valuemin={220}
      aria-valuemax={420}
      aria-valuenow={sidebarWidth}
      tabIndex={0}
      title="Geser untuk mengubah lebar. Klik dua kali untuk reset."
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) updateSidebarWidth(event.clientX); }}
      onPointerUp={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) { updateSidebarWidth(event.clientX, true); event.currentTarget.releasePointerCapture(event.pointerId); } }}
      onDoubleClick={() => updateSidebarWidth(256, true)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "Home") {
          event.preventDefault();
          updateSidebarWidth(event.key === "Home" ? 256 : sidebarWidth + (event.key === "ArrowRight" ? 12 : -12), true);
        }
      }}
    />    {mobileNav && <button className="nav-backdrop" aria-label="Tutup menu" onClick={() => setMobileNav(false)}/>}
    <main className="main-area">
      <header className="topbar"><button className="icon-button mobile-menu" aria-label={mobileNav ? "Tutup menu navigasi" : "Buka menu navigasi"} aria-expanded={mobileNav} aria-controls="primary-navigation" onClick={() => setMobileNav((open) => !open)}><Menu size={20}/></button><div className="breadcrumbs"><span title={currentSession.workspace.name}>{currentSession.workspace.name}</span><span className="crumb-slash">/</span><strong title={PAGE_LABELS[page]}>{PAGE_LABELS[page]}</strong><span className={`page-mode-pill mode-${PAGE_CONFIG[page].mode}`}>{PAGE_CONFIG[page].mode === "demo" ? "Demo" : PAGE_CONFIG[page].mode === "preview" ? "Pratinjau" : "Workspace"}</span></div><div className="top-actions"><button className="search-trigger" aria-label="Pencarian belum tersedia" title="Pencarian belum tersedia" disabled><Search size={16}/><span>Pencarian belum tersedia</span></button><button className="icon-button help-top" aria-label="Bantuan" onClick={() => setShowHelp(true)}><CircleHelp size={18}/></button><button className="icon-button notification-button" aria-label="Buka laporan dan notifikasi" title="Buka laporan dan notifikasi" onClick={() => allowedPages.includes("Laporan & Notifikasi") ? navigateTo("Laporan & Notifikasi", "Notifikasi") : notify("Pusat notifikasi belum tersedia untuk role akun ini.")}><Bell size={18}/></button><span className="top-divider"/><button className="top-avatar" aria-label="Buka profil pengguna" onClick={() => navigateTo("Profil")}>{userInitials}</button></div></header>

      <div className="page-content">
        <div className="demo-banner"><span className="demo-pulse"/><strong>Status integrasi</strong><span>{INTEGRATION_SUMMARY.label}. {INTEGRATION_SUMMARY.detail}</span><button onClick={() => navigateTo("Marketplace & Toko")}>Lihat status integrasi <ArrowRight size={13}/></button></div>
        {page === "Dashboard" && <Dashboard range={range} setRange={setRange} channelFilter={channelFilter} setChannelFilter={setChannelFilter} visibleOrders={visibleOrders} notify={notify}/>}
        {page === "Pesanan" && <OrdersApiPage notify={notify}/>}
        {page === "Inventory" && <InventoryApiPage notify={notify}/>}
        {page === "Warehouse Scan" && <ScanLookupPage notify={notify}/>}
        {page === "Barcode & Label" && <BarcodeRegistryPage notify={notify} onOpenInventory={() => navigateTo("Inventory")}/>}
        {page === "Unified Inbox" && <InboxApiPage notify={notify}/>}
        {page === "CS Analytics" && <ServiceAnalyticsPage/>}
        {page === "Pengaturan" && <WorkspaceSettingsPage workspace={currentSession.workspace} session={currentSession} onNavigate={navigateTo}/>}
        {page === "Marketplace & Toko" && <ConnectionsPage notify={notify}/>}
        {page === "Sync Center" && <SyncCenterPage/>}
        {page === "Laporan & Notifikasi" && <ReportsPage key={reportsSection} initialSection={reportsSection} notify={notify} onNavigate={(target) => navigateTo(target)}/>}
        {page === "Audit Log" && <AuditPage/>}
        {page === "Manajemen User" && <TeamApiPage notify={notify}/>}
        {page === "Profil" && <ProfileApiPage notify={notify}/>}
        {["Produk & SKU", "Stock Opname", "Picking & Packing"].includes(page) && <ModulePreviewPage page={page as "Produk & SKU" | "Stock Opname" | "Picking & Packing"} notify={notify}/>}
        <footer className="page-footer"><span>{COPYRIGHT_TEXT}</span><span><i className="status-dot status-dot-muted"/> Sumber data ditandai per halaman · {INTEGRATION_SUMMARY.liveEnabled ? "Ada koneksi live" : "Integrasi live belum aktif"}</span></footer>
      </div>
    </main>
    {toast && <div className="toast"><Check size={17}/>{toast}</div>}
    {showHelp && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowHelp(false); }}><div className="help-modal"><button className="icon-button modal-close" aria-label="Tutup" onClick={() => setShowHelp(false)}><X size={18}/></button><div className="modal-icon"><Headset size={22}/></div><p className="eyebrow">BANTUAN IPTEKNESIA</p><h2>Ada yang bisa kami bantu?</h2><p>Hubungi administrator workspace untuk pertanyaan integrasi dan akses akun.</p><button className="button-primary" onClick={() => { setShowHelp(false); notify("Permintaan bantuan dicatat di mode demo."); }}>Mengerti</button></div></div>}
  </div>;
}

function Dashboard({ range, setRange, channelFilter, setChannelFilter, visibleOrders, notify }: { range: string; setRange: (v: string) => void; channelFilter: ChannelId | "all"; setChannelFilter: (v: ChannelId | "all") => void; visibleOrders: typeof orders; notify: (m: string) => void }) {
  const [workspaceData, setWorkspaceData] = useState<{ gmv: number; orderCount: number; unitsSold: number; averageOrderValue: number; byStatus: { paid: number; processing: number; shipped: number; cancelled: number }; openConversations: number; latest: Array<{ id: string; customer: string; total: number; status: string; channel: ChannelId }> } | null>(null);
  useEffect(() => {
    let active = true;
    // The reference dashboard uses the existing, clearly labeled demo fixtures.
    // Workspace data remains available through ?view=workspace.
    if (new URLSearchParams(window.location.search).get("view") !== "workspace") return;
    async function load() {
      const api = "";
      const session = await fetch(`${api}/api/v1/auth/me`, { credentials: "include", cache: "no-store" });
      if (!session.ok) return;
      const [summaryResponse, ordersResponse] = await Promise.all([
        fetch(`${api}/api/v1/dashboard/summary`, { credentials: "include", cache: "no-store" }),
        fetch(`${api}/api/v1/orders`, { credentials: "include", cache: "no-store" }),
      ]);
      if (!summaryResponse.ok || !ordersResponse.ok) return;
      const summary = await summaryResponse.json() as { gmv: number; orderCount: number; unitsSold: number; averageOrderValue: number; byStatus: { paid: number; processing: number; shipped: number; cancelled: number }; openConversations: number };
      const recent = await ordersResponse.json() as { data: Array<{ externalId: string; customer: string; total: number; status: string; store: { channel: string } }> };
      const channelByName: Record<string, ChannelId> = { SHOPEE: "shopee", TOKOPEDIA: "tokopedia", TIKTOK_SHOP: "tiktok_shop", BLIBLI: "blibli" };
      if (active) setWorkspaceData({ ...summary, latest: recent.data.slice(0, 4).map((row) => ({ id: row.externalId, customer: row.customer, total: Number(row.total), status: row.status.toLowerCase(), channel: channelByName[row.store.channel] ?? "shopee" })) });
    }
    void load().catch(() => undefined);
    return () => { active = false; };
  }, []);
  if (workspaceData) return <WorkspaceDashboard data={workspaceData}/>;
  const days = range === "Hari ini" ? 1 : range === "7 hari" ? 7 : 30;
  const from = new Date(`${demoReferenceDate}T00:00:00+07:00`);
  from.setDate(from.getDate() - days + 1);
  const rangeOrders = visibleOrders.filter((order) => new Date(order.placedAt) >= from);
  const acceptedOrders = rangeOrders.filter((order) => order.status !== "cancelled");
  const gmv = acceptedOrders.reduce((sum, order) => sum + order.total, 0);
  const soldUnits = acceptedOrders.reduce((sum, order) => sum + order.itemCount, 0);
  const paidCount = rangeOrders.filter((order) => order.status === "paid").length;
  const averageValue = acceptedOrders.length ? Math.round(gmv / acceptedOrders.length) : 0;
  const salesByChannel = channels.map((channel) => ({ ...channel, total: acceptedOrders.filter((order) => order.channel === channel.channel).reduce((sum, order) => sum + order.total, 0) }));
  const lowStockCount = products.filter((product) => product.onHand - product.reserved - product.buffer <= 5).length;
  return <>
    <div className="page-heading"><div><div className="eyebrow">PRATINJAU DEMO</div><h1>Ringkasan bisnis<span className="heading-period">.</span></h1><p>Ringkasan dihitung dari pesanan contoh pada rentang yang dipilih.</p></div><div className="heading-actions"><button className="button-secondary" onClick={() => notify("Data contoh bersifat tetap dan tidak menarik data marketplace.")}><Activity size={15}/> Status data</button><button className="button-primary" onClick={() => notify("Ekspor tersedia setelah data workspace dipilih.")}><Download size={15}/> Ekspor</button></div></div>
    <div className="summary-toolbar"><div className="range-tabs">{["Hari ini", "7 hari", "30 hari"].map((item) => <button key={item} className={range === item ? "range-active" : ""} onClick={() => setRange(item)}>{item}</button>)}</div><button className="select-control" onClick={() => setChannelFilter(channelFilter === "all" ? "shopee" : "all")}><SlidersHorizontal size={14}/>{channelFilter === "all" ? "Semua kanal" : "Shopee"}<ChevronDown size={14}/></button></div>
    <section className="metric-grid" aria-label="Metrik penjualan"><MetricCard label="Nilai pesanan aktif" value={rupiah(gmv)} delta="Demo" positive helper={`${acceptedOrders.length} pesanan tidak dibatalkan`} icon="revenue"/><MetricCard label="Menunggu proses" value={String(paidCount)} delta="Demo" positive helper="status dibayar pada data contoh" icon="orders"/><MetricCard label="Unit dalam pesanan" value={String(soldUnits)} delta="Demo" positive helper="pesanan tidak dibatalkan" icon="units"/><MetricCard label="Rata-rata pesanan" value={rupiah(averageValue)} delta="Demo" positive helper="nilai per pesanan aktif" icon="average"/></section>
    <section className="overview-grid"><SalesChart range={range} rows={visibleOrders}/><div className="channel-performance panel"><div className="panel-header"><div><h2>Nilai per kanal</h2><p>Pesanan demo · {range.toLocaleLowerCase()}</p></div><span className="mock-status">DEMO</span></div><div className="channel-total"><strong>{rupiah(gmv)}</strong><span>Nilai pesanan aktif</span></div><div className="channel-bars">{salesByChannel.map((channel) => { const width = gmv ? Math.round(channel.total / gmv * 100) : 0; return <div className="channel-row" key={channel.channel}><div className="channel-row-label"><ChannelMark channel={channel.channel} small/><span>{channel.displayName}</span><strong>{rupiah(channel.total)}</strong></div><div className="bar-track"><span style={{ width: `${width}%`, backgroundColor: channelColor[channel.channel] }}/></div></div>; })}</div><button className="text-link" onClick={() => notify("Nilai di atas dihitung dari pesanan demo yang difilter.")}>Cara membaca ringkasan <ArrowRight size={14}/></button></div></section>
    <section className="lower-grid"><div className="orders-panel panel"><div className="panel-header"><div><h2>Pesanan terbaru</h2><p>{rangeOrders.length} pesanan demo pada rentang ini</p></div><button className="text-link" onClick={() => notify("Gunakan menu Pesanan untuk mencari dan memfilter data lebih lanjut.")}>Lihat pesanan <ArrowRight size={14}/></button></div><div className="filter-row"><div className="filter-pills">{(["all", "shopee", "tokopedia", "tiktok_shop", "blibli"] as const).map((filter) => <button key={filter} className={channelFilter === filter ? "filter-active" : ""} onClick={() => setChannelFilter(filter)}>{filter === "all" ? "Semua" : channels.find((item) => item.channel === filter)?.displayName}</button>)}</div></div><OrderTable rows={rangeOrders}/></div><div className="operations-panel panel"><div className="panel-header"><div><h2>Perlu perhatian</h2><p>Ringkasan dari katalog dan pesanan demo</p></div><span className="attention-count">{Number(paidCount > 0) + Number(lowStockCount > 0)}</span></div><div className="attention-list"><AttentionItem icon={<ShoppingBag size={16}/>} tone="blue" title="Pesanan menunggu proses" detail={`${paidCount} pesanan berstatus dibayar`} onClick={() => notify("Lihat pesanan berstatus dibayar pada menu Pesanan.")}/><AttentionItem icon={<Boxes size={16}/>} tone="amber" title="Stok mendekati buffer" detail={`${lowStockCount} SKU perlu ditinjau`} onClick={() => notify("Buka Inventory untuk melihat saldo dan buffer.")}/><AttentionItem icon={<MessageSquareText size={16}/>} tone="violet" title="Chat marketplace" detail="Belum terhubung" onClick={() => notify("Koneksi dan kapabilitas chat belum diverifikasi.")}/></div><div className="sync-summary"><div className="sync-summary-top"><span><Activity size={14}/> Status sinkronisasi</span><span className="mock-status">BELUM AKTIF</span></div><p>Angka dashboard berasal dari fixture lokal, bukan koneksi toko.</p><button className="text-link" onClick={() => setChannelFilter("all")}>Lihat semua kanal <ArrowRight size={13}/></button></div></div></section>
    <div className="bottom-note"><ShieldCheck size={16}/><span>Aktivitas nyata hanya akan muncul setelah koneksi resmi disetujui dan disiapkan.</span><button onClick={() => notify("Kapabilitas marketplace perlu diverifikasi per kanal.")}>Pelajari status integrasi</button></div>
  </>;
}

function WorkspaceDashboard({ data }: { data: { gmv: number; orderCount: number; unitsSold: number; averageOrderValue: number; byStatus: { paid: number; processing: number; shipped: number; cancelled: number }; openConversations: number; latest: Array<{ id: string; customer: string; total: number; status: string; channel: ChannelId }> } }) {
  const money = (amount: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(amount);
  return <><div className="page-heading"><div><div className="eyebrow">DATA RUANG KERJA · REKAP PESANAN TERSIMPAN</div><h1>Ringkasan bisnis<span className="heading-period">.</span></h1><p>Angka dihitung dari data yang tersimpan di workspace saat ini.</p></div><span className="source-pill">DATA RUANG KERJA</span></div><section className="metric-grid"><MetricCard label="Total nilai pesanan" value={money(data.gmv)} delta="Tersimpan" positive helper="belum termasuk data live kanal" icon="revenue"/><MetricCard label="Jumlah pesanan" value={String(data.orderCount)} delta="Workspace" positive helper="pesanan yang sudah dimuat" icon="orders"/><MetricCard label="Unit terjual" value={String(data.unitsSold)} delta="Workspace" positive helper="berdasarkan baris pesanan" icon="units"/><MetricCard label="Rata-rata pesanan" value={money(data.averageOrderValue)} delta="Workspace" positive helper="nilai per pesanan" icon="average"/></section><section className="lower-grid"><div className="orders-panel panel"><div className="panel-header"><div><h2>Pesanan terbaru</h2><p>Data tersimpan dalam workspace</p></div></div><OrderTable rows={data.latest.map((order) => ({ ...order, placedAt: "Tersimpan", itemCount: 1, status: order.status as "paid" | "processing" | "shipped" | "cancelled" }))}/></div><div className="operations-panel panel"><div className="panel-header"><div><h2>Ringkasan operasional</h2><p>Status pesanan yang sudah dimuat</p></div></div><div className="attention-list"><div className="attention-item"><span className="attention-copy"><strong>Menunggu diproses</strong><small>{data.byStatus.paid} pesanan</small></span></div><div className="attention-item"><span className="attention-copy"><strong>Sedang diproses</strong><small>{data.byStatus.processing} pesanan</small></span></div><div className="attention-item"><span className="attention-copy"><strong>Sudah dikirim</strong><small>{data.byStatus.shipped} pesanan</small></span></div><div className="attention-item"><span className="attention-copy"><strong>Percakapan terbuka</strong><small>{data.openConversations} percakapan</small></span></div></div><div className="sync-summary"><div className="sync-summary-top"><span>Kapabilitas kanal</span><span className="mock-status">DEMO</span></div><p>Ringkasan ini belum menarik data langsung dari marketplace.</p></div></div></section></>;
}

function MetricCard({ label, value, delta, positive, helper, icon }: { label: string; value: string; delta: string; positive: boolean; helper: string; icon: string }) {
  const Icon = icon === "revenue" ? ArrowUpRight : icon === "orders" ? ShoppingBag : icon === "units" ? Boxes : ArrowDownRight;
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><span className={`metric-icon metric-${icon}`}><Icon size={16}/></span></div><strong className="metric-value">{value}</strong><div className="metric-foot"><span className={`metric-delta ${delta.endsWith("%") ? positive ? "delta-positive" : "delta-neutral" : "delta-context"}`}>{delta.endsWith("%") ? positive ? <ArrowUpRight size={13}/> : <ArrowDownRight size={13}/> : <i/>} {delta}</span><span>{helper}</span></div></article>;
}

function SalesChart({ range, rows }: { range: string; rows: typeof orders }) {
  const chartOrders = rows.filter((order) => order.status !== "cancelled");
  let labels: string[];
  let values: number[];
  if (range === "Hari ini") {
    labels = ["08", "10", "12", "14", "16", "18"];
    values = labels.map((_, index) => chartOrders.filter((order) => order.placedAt.slice(0, 10) === demoReferenceDate && Math.floor(new Date(order.placedAt).getHours() / 2) - 4 === index).reduce((sum, order) => sum + order.total, 0));
  } else {
    const end = new Date(`${demoReferenceDate}T12:00:00+07:00`);
    labels = Array.from({ length: 7 }, (_, index) => { const date = new Date(end); date.setDate(end.getDate() - 6 + index); return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }); });
    values = Array.from({ length: 7 }, (_, index) => { const date = new Date(end); date.setDate(end.getDate() - 6 + index); const key = date.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }); return chartOrders.filter((order) => order.placedAt.slice(0, 10) === key).reduce((sum, order) => sum + order.total, 0); });
  }
  const maxValue = Math.max(...values, 1);
  const points = values.map((value, index) => ({ x: values.length === 1 ? 250 : index * (500 / (values.length - 1)), y: 112 - value / maxValue * 92 }));
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" ");
  const total = chartOrders.reduce((sum, order) => sum + order.total, 0);
  const axisLabels = [maxValue, Math.round(maxValue * .66), Math.round(maxValue * .33), 0];
  return <div className="sales-chart panel"><div className="panel-header"><div><h2>Nilai pesanan per waktu</h2><p>{range === "Hari ini" ? "Dikelompokkan per dua jam" : "Riwayat contoh yang tersedia"}</p></div><span className="mock-status">DEMO</span></div><div className="chart-callout"><strong>{rupiah(total)}</strong><span><i/> {chartOrders.length} pesanan aktif</span></div><div className="chart-wrap"><div className="chart-y-labels">{axisLabels.map((value, index) => <span key={index}>{rupiah(value).replace(",00", "")}</span>)}</div><svg viewBox="0 0 500 125" preserveAspectRatio="none" role="img" aria-label={`Grafik nilai pesanan demo ${range}`}><defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#2878d8" stopOpacity=".18"/><stop offset="1" stopColor="#2878d8" stopOpacity="0"/></linearGradient></defs><path d={points.length ? `${path} L500 125 L0 125Z` : ""} fill="url(#areaFill)"/><path d={path} fill="none" stroke="#2c7ad7" strokeWidth="2.7" strokeLinecap="round"/>{points.map((point) => <circle key={`${point.x}-${point.y}`} cx={point.x} cy={point.y} r="3.5" fill="#fff" stroke="#2c7ad7" strokeWidth="2"/>)}<g className="chart-grid"><path d="M0 5H500 M0 43H500 M0 82H500 M0 120H500"/></g></svg><div className="chart-x-labels">{labels.map((label) => <span key={label}>{range === "Hari ini" ? `${label}.00` : label}</span>)}</div></div></div>;
}

function OrderTable({ rows }: { rows: typeof orders }) {
  return <div className="table-scroll"><table className="orders-table"><thead><tr><th>ID PESANAN</th><th>PELANGGAN</th><th>KANAL</th><th>WAKTU</th><th>TOTAL</th><th>STATUS</th><th/></tr></thead><tbody>{rows.map((order) => { const parsed = new Date(order.placedAt); const placedAt = Number.isNaN(parsed.getTime()) ? order.placedAt : parsed.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }); return <tr key={order.id}><td><strong>{order.id}</strong></td><td><span className="customer-cell"><i>{order.customer.split(" ").map((part) => part[0]).slice(0, 2).join("")}</i>{order.customer}</span></td><td><ChannelMark channel={order.channel} small/></td><td>{placedAt}</td><td><strong>{rupiah(order.total)}</strong></td><td><span className={`order-status status-${order.status}`}>{order.status === "processing" ? "Diproses" : order.status === "paid" ? "Dibayar" : order.status === "shipped" ? "Dikirim" : "Dibatalkan"}</span></td><td><button className="row-more" aria-label={`Detail ${order.id}`}><MoreHorizontal size={16}/></button></td></tr>; })}</tbody></table>{rows.length === 0 && <div className="empty-table">Tidak ada pesanan untuk kanal ini.</div>}</div>;
}

function AttentionItem({ icon, tone, title, detail, onClick }: { icon: React.ReactNode; tone: string; title: string; detail: string; onClick: () => void }) {
  return <button className="attention-item" onClick={onClick}><span className={`attention-icon tone-${tone}`}>{icon}</span><span className="attention-copy"><strong>{title}</strong><small>{detail}</small></span><ArrowRight size={15}/></button>;
}
function ConnectionsPage({ notify }: { notify: (m: string) => void }) {
  return <><div className="page-heading"><div><div className="eyebrow">PENGATURAN KANAL</div><h1>Koneksi kanal<span className="heading-period">.</span></h1><p>Kelola kanal penjualan serta periksa kapabilitas yang sudah diverifikasi.</p></div><button className="button-primary" onClick={() => notify("Hubungkan toko akan tersedia setelah kredensial dan persetujuan resmi tersedia.")}><Link2 size={15}/> Hubungkan toko</button></div><div className="integration-callout"><div className="integration-callout-icon"><ShieldCheck size={19}/></div><div><strong>Status koneksi marketplace</strong><p>{INTEGRATION_SUMMARY.label}. {INTEGRATION_SUMMARY.detail}</p></div><span className="mock-status">{INTEGRATION_SUMMARY.liveEnabled ? "TERHUBUNG" : "BELUM LIVE"}</span></div><div className="connection-grid">{channels.map((channel) => <article className="connection-card" key={channel.channel}><div className="connection-card-top"><ChannelMark channel={channel.channel}/><span className={`connection-state ${channel.connection === "mock_only" ? "state-mock" : "state-unverified"}`}><i/> {channel.connection === "mock_only" ? "Data simulasi" : "Belum diverifikasi"}</span></div><h2>{channel.displayName}</h2><p>{channel.note}</p><div className="capability-list">{([["Pesanan", channel.orders], ["Stok", channel.inventory], ["Chat", channel.chat]] as const).map(([name, state]) => <div key={name}><span>{name}</span><strong className="capability-unknown"><i/> {state === "mock_only" ? "Simulasi" : "Belum diverifikasi"}</strong></div>)}</div><button className="button-secondary connection-action" onClick={() => notify(`Status ${channel.displayName}: belum ada akses live yang diverifikasi.`)}>Lihat status & persyaratan <ArrowRight size={14}/></button></article>)}</div><div className="capability-footnote"><ShieldCheck size={15}/><span>Label “belum diverifikasi” berarti aplikasi belum membuktikan ketersediaan API atau izin untuk akun yang dipakai.</span></div></>;
}

function ReportsPage({ notify, onNavigate, initialSection }: { notify: (m: string) => void; onNavigate: (page: Page) => void; initialSection: "Laporan" | "Notifikasi" }) {
  const [selectedSection, setSelectedSection] = useState<"Laporan" | "Notifikasi" | null>(null);
  const section = selectedSection ?? initialSection;
  const [snapshot, setSnapshot] = useState<{ products: number; demoProducts: number; orders: number; conversations: number } | null>(null);
  const [snapshotError, setSnapshotError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const responses = await Promise.all(["/api/v1/products", "/api/v1/orders", "/api/v1/inbox/conversations"].map((path) => fetch(path, { credentials: "include", cache: "no-store", signal: controller.signal })));
        if (responses.some((response) => !response.ok)) throw new Error("Ringkasan workspace belum dapat dimuat.");
        const [productsResult, ordersResult, inboxResult] = await Promise.all(responses.map((response) => response.json())) as [{ data: Array<{ masterSku: string }> }, { data: unknown[] }, { data: unknown[] }];
        setSnapshot({ products: productsResult.data.length, demoProducts: productsResult.data.filter((item) => item.masterSku.startsWith("DEMO-")).length, orders: ordersResult.data.length, conversations: inboxResult.data.length });
        setSnapshotError("");
      } catch (cause) {
        if (!controller.signal.aborted) setSnapshotError(cause instanceof Error ? cause.message : "Status workspace belum dapat dimuat.");
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  return <><div className="page-heading"><div><div className="eyebrow">LAPORAN & NOTIFIKASI</div><h1>{section === "Laporan" ? "Laporan" : "Pusat Notifikasi"}<span className="heading-period">.</span></h1><p>{section === "Laporan" ? "Ringkasan data workspace dan ekspor laporan operasional." : "Status operasional yang perlu diketahui tim workspace."}</p></div><span className="source-pill">DATA WORKSPACE</span></div>
    <div className="service-tabs" role="tablist" aria-label="Laporan dan notifikasi"><button role="tab" aria-selected={section === "Laporan"} className={section === "Laporan" ? "active" : ""} onClick={() => setSelectedSection("Laporan")}>Laporan</button><button role="tab" aria-selected={section === "Notifikasi"} className={section === "Notifikasi" ? "active" : ""} onClick={() => setSelectedSection("Notifikasi")}>Notifikasi</button></div>
    {snapshotError && <div className="inbox-error" role="status">{snapshotError}</div>}
    {section === "Laporan" ? <><section className="report-summary-strip" aria-label="Ringkasan workspace">{[["Master SKU", snapshot ? String(snapshot.products) : "—"], ["Produk demo", snapshot ? String(snapshot.demoProducts) : "—"], ["Pesanan tersimpan", snapshot ? String(snapshot.orders) : "—"], ["Percakapan tersimpan", snapshot ? String(snapshot.conversations) : "—"]].map(([label, value]) => <article className="panel" key={label}><span>{label}</span><strong>{value}</strong></article>)}</section><div className="report-feature"><div className="report-feature-icon"><Activity size={21}/></div><div><span className="eyebrow">EKSPOR WORKSPACE</span><h2>Ekspor pesanan tersimpan</h2><p>CSV hanya berisi pesanan yang tersimpan; produk demo tidak dihitung sebagai pesanan.</p><button className="button-primary" onClick={() => void downloadOrderReport(notify)}>Unduh CSV <ArrowRight size={14}/></button></div><div className="report-ready-card"><span><Activity size={15}/> Sumber data</span><strong>Workspace</strong><small>Ringkasan terakhir dimuat dari API workspace.</small></div></div><div className="report-grid"><ReportCard icon={<Boxes size={18}/>} title="Inventory" detail="Saldo, buffer, ketersediaan, dan riwayat pergerakan SKU." onClick={() => onNavigate("Inventory")}/><ReportCard icon={<MessageSquareText size={18}/>} title="Analitik Layanan Pelanggan" detail="Distribusi percakapan dan beban kerja petugas." onClick={() => onNavigate("CS Analytics")}/><ReportCard icon={<Truck size={18}/>} title="Pesanan" detail="Daftar pesanan tersimpan dengan pencarian dan filter." onClick={() => onNavigate("Pesanan")}/></div></> : <><article className="panel notification-status-intro"><div><span className="source-pill">STATUS SISTEM</span><h2>Status workspace</h2><p>Panel ini menampilkan status operasional. Notifikasi transaksi otomatis belum tersedia karena kanal live belum aktif.</p></div></article><div className="report-status-list"><article className="panel report-status-item"><span className="report-status-icon"><Link2 size={17}/></span><div><strong>Koneksi marketplace</strong><p>{INTEGRATION_SUMMARY.label}. {INTEGRATION_SUMMARY.detail}</p></div><span className="mock-status">BELUM LIVE</span></article><article className="panel report-status-item"><span className="report-status-icon"><Boxes size={17}/></span><div><strong>Katalog produk</strong><p>{snapshot ? `${snapshot.demoProducts} produk berawalan DEMO- tersimpan sebagai contoh; belum memiliki listing kanal.` : "Status katalog belum dapat dimuat."}</p></div><span className="source-pill">{snapshot ? "DATA DEMO" : "BELUM DIMUAT"}</span></article><article className="panel report-status-item"><span className="report-status-icon"><Activity size={17}/></span><div><strong>Aktivitas workspace</strong><p>{snapshot ? `${snapshot.orders} pesanan dan ${snapshot.conversations} percakapan tersimpan.` : "Status aktivitas belum dapat dimuat."}</p></div><span className="source-pill">DATA WORKSPACE</span></article></div></>}
  </>;
}

function ReportCard({ icon, title, detail, onClick }: { icon: React.ReactNode; title: string; detail: string; onClick: () => void }) {
  return <button className="report-card" onClick={onClick}><span className="report-card-icon">{icon}</span><strong>{title}</strong><p>{detail}</p><span className="report-card-link">Buka laporan <ArrowRight size={14}/></span></button>;
}

type AuditRow = { id: string; action: string; resource: string; resourceId: string; reason: string | null; createdAt: string; actor: { id: string; name: string; email: string } };
function AuditPage() {
  const [events, setEvents] = useState<AuditRow[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async (next?: string | null, append = false) => {
    try {
      const api = "";
      const query = new URLSearchParams({ limit: "50" }); if (next) query.set("cursor", next);
      const response = await fetch(`${api}/api/v1/audit/events?${query}`, { credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 401 ? "Masuk ke workspace untuk melihat aktivitas." : response.status === 403 ? "Akses catatan aktivitas hanya tersedia untuk peran manajerial." : "Catatan aktivitas tidak dapat dimuat.");
      const result = await response.json() as { data: AuditRow[]; nextCursor: string | null };
      setEvents((current) => append ? [...current, ...result.data] : result.data);
      setNextCursor(result.nextCursor); setError("");
    } catch (cause) { const message = cause instanceof Error ? cause.message : "Tidak dapat menghubungi layanan aktivitas."; setError(message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    const api = "";
    fetch(`${api}/api/v1/audit/events?limit=50`, { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(response.status === 401 ? "Masuk ke workspace untuk melihat aktivitas." : response.status === 403 ? "Akses catatan aktivitas hanya tersedia untuk peran manajerial." : "Catatan aktivitas tidak dapat dimuat.");
        return await response.json() as { data: AuditRow[]; nextCursor: string | null };
      })
      .then((result) => { if (active) { setEvents(result.data); setNextCursor(result.nextCursor); } })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Tidak dapat menghubungi layanan aktivitas."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const actionLabels: Record<string, string> = {
    "inventory.adjusted": "Penyesuaian stok", "inventory.buffer_changed": "Buffer stok diubah",
    "inventory.reserved": "Stok dipesan", "inventory.reservation_release": "Reservasi dilepas",
    "inventory.reservation_fulfill": "Reservasi dipenuhi", "inbox.reply_previewed": "Balasan disimpan lokal",
    "inbox.status_changed": "Status percakapan diubah", "inbox.assignee_changed": "Agen percakapan diubah",
    "product.created": "Produk dibuat", "product.updated": "Produk diperbarui", "listing.mapping_changed": "Pemetaan listing diubah",
    "user.created": "Anggota ditambahkan", "user.activated": "Anggota diaktifkan", "user.deactivated": "Anggota dinonaktifkan",
    "mock.inbound_received": "Pesan contoh diterima",
  };
  return <><div className="page-heading"><div><div className="eyebrow">KEAMANAN & TRANSPARANSI</div><h1>Audit Log<span className="heading-period">.</span></h1><p>Riwayat perubahan penting yang dilakukan anggota di workspace ini.</p></div><button className="button-secondary" onClick={() => { setLoading(true); void load(); }}>Muat ulang</button></div><div className="integration-callout"><div className="integration-callout-icon"><ShieldCheck size={19}/></div><div><strong>Catatan lintas anggota</strong><p>Riwayat dibatasi ke workspace aktif dan hanya mencakup perubahan yang tercatat oleh aplikasi.</p></div><span className="source-pill">AUDIT LOG</span></div><section className="panel audit-panel"><div className="panel-header"><div><h2>Perubahan terbaru</h2><p>{events.length} aktivitas dimuat</p></div></div>{error ? <div className="empty-table">{error}</div> : events.length === 0 && !loading ? <div className="empty-table">Belum ada aktivitas tercatat.</div> : <div className="audit-list">{events.map((event) => <article className="audit-row" key={event.id}><span className="audit-mark"><History size={16}/></span><div className="audit-copy"><strong>{actionLabels[event.action] ?? event.action.replaceAll(".", " ")}</strong><span>{event.actor.name} · {event.resource} · {event.resourceId}</span>{event.reason && <small>Alasan: {event.reason}</small>}</div><time dateTime={event.createdAt}>{new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.createdAt))}</time></article>)}</div>}{loading && <div className="empty-table">Memuat aktivitas…</div>}{!loading && nextCursor && <div className="audit-more"><button className="button-secondary" onClick={() => { setLoading(true); void load(nextCursor, true); }}>Muat aktivitas sebelumnya</button></div>}</section></>;
}

async function downloadOrderReport(notify: (message: string) => void) {
  try {
    const api = "";
    const response = await fetch(`${api}/api/v1/reports/orders.csv`, { credentials: "include" });
    if (!response.ok) { notify(response.status === 401 ? "Masuk ke workspace untuk mengekspor laporan." : "Laporan tidak dapat dibuat untuk akun ini."); return; }
    const blob = await response.blob();
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = href; link.download = "ipteknesia-orders.csv"; link.click(); URL.revokeObjectURL(href);
    notify("Ekspor CSV pesanan berhasil diunduh.");
  } catch { notify("Tidak dapat menghubungi API laporan."); }
}
