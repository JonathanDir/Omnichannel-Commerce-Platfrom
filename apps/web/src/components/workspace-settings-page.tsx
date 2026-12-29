"use client";

import { useState } from "react";
import { ArrowRight, Bell, Building2, CheckCircle2, Clock3, Database, Link2, LockKeyhole, Package, ShieldCheck, Users } from "lucide-react";
import { INTEGRATION_SUMMARY, SETTINGS_TABS, type Page } from "@/lib/app-ui-config";

type SettingsTab = typeof SETTINGS_TABS[number]["id"];
type Workspace = { name: string; slug: string };
type Session = { user: { id: string; name: string; email: string; role: string }; workspace: Workspace };

const policyCards = {
  operations: [
    { title: "Percakapan", detail: "Penugasan dan status percakapan dikelola melalui Kotak Masuk Terpadu.", icon: Bell, destination: "Unified Inbox" as Page, action: "Buka Kotak Masuk" },
    { title: "Inventory", detail: "Saldo, reservasi, dan buffer diperiksa pada halaman Inventory.", icon: Package, destination: "Inventory" as Page, action: "Buka Inventory" },
    { title: "SLA & jam layanan", detail: "Target waktu respons dan jam operasional belum dikonfigurasi.", icon: Clock3 },
  ],
  security: [
    { title: "Sesi akun", detail: "Sesi pengguna workspace aktif dan dikelola oleh server.", icon: LockKeyhole },
    { title: "Akses berdasarkan peran", detail: "Menu ditampilkan sesuai role sesi. Otorisasi API tetap menjadi pemeriksaan server.", icon: ShieldCheck, destination: "Manajemen User" as Page, action: "Buka Manajemen User" },
  ],
  other: [
    { title: "Retensi data", detail: "Masa penyimpanan percakapan, pesanan, dan aktivitas belum ditetapkan.", icon: Database },
    { title: "Preferensi workspace", detail: "Pengaturan tambahan belum tersedia pada implementasi saat ini.", icon: Building2 },
  ],
} as const;

export function WorkspaceSettingsPage({ workspace, session, onNavigate }: {
  workspace: Workspace;
  session: Session;
  onNavigate: (page: Page, reportTab?: "Laporan" | "Notifikasi") => void;
}) {
  const [tab, setTab] = useState<SettingsTab>("general");
  const activeTab = SETTINGS_TABS.find((item) => item.id === tab)!;

  function selectTab(id: SettingsTab) {
    const destination = SETTINGS_TABS.find((item) => item.id === id)!;
    if (destination.kind === "route") {
      onNavigate(destination.page, "reportTab" in destination ? destination.reportTab : undefined);
      return;
    }
    setTab(id);
  }

  const metrics = [
    { label: "Total pengguna", value: "—", detail: "Lihat daftar di Manajemen User", icon: Users },
    { label: "Total peran", value: "—", detail: "Dikelola melalui definisi role server", icon: ShieldCheck },
    { label: "Integrasi aktif", value: `${INTEGRATION_SUMMARY.connected}/${INTEGRATION_SUMMARY.total}`, detail: INTEGRATION_SUMMARY.liveEnabled ? "Kanal terhubung live" : "Kanal live belum aktif", icon: Link2 },
    { label: "Template notifikasi", value: "Belum dikonfigurasi", detail: "Jumlah template belum tersedia", icon: Bell },
    { label: "Status keamanan", value: "Belum dievaluasi", detail: `Sesi aktif · Role: ${session.user.role}`, icon: CheckCircle2 },
  ];

  return <section className="settings-page">
    <div className="settings-status-banner" role="status">
      <span className={`settings-status-mark ${INTEGRATION_SUMMARY.liveEnabled ? "is-live" : ""}`} />
      <div><strong>Status integrasi</strong><span>{INTEGRATION_SUMMARY.label}. {INTEGRATION_SUMMARY.detail}</span></div>
      <button type="button" className="text-link" onClick={() => onNavigate("Marketplace & Toko")}>Lihat kanal <ArrowRight size={15}/></button>
    </div>

    <header className="page-heading settings-heading"><div><div className="eyebrow">ADMINISTRATION</div><h1>Pengaturan Workspace<span className="heading-period">.</span></h1><p>Identitas ruang kerja dan ringkasan kebijakan operasional.</p></div></header>

    <section className="settings-kpi-grid" aria-label="Ringkasan workspace">
      {metrics.map(({ label, value, detail, icon: Icon }) => <article className="settings-kpi" key={label}><span className="settings-kpi-icon"><Icon size={18}/></span><div><small>{label}</small><strong title={value}>{value}</strong><span>{detail}</span></div></article>)}
    </section>

    <nav className="settings-tabs" aria-label="Navigasi Pengaturan">
      {SETTINGS_TABS.map((item) => <button key={item.id} id={`settings-tab-${item.id}`} type="button" aria-current={item.kind === "local" && tab === item.id ? "page" : undefined} className={item.kind === "local" && tab === item.id ? "active" : ""} onClick={() => selectTab(item.id)}>{item.label}</button>)}
    </nav>

    <div id="settings-tabpanel" className="settings-content-grid" aria-label={activeTab.label}>
      {tab === "general" ? <>
        <article className="panel settings-panel settings-workspace-panel">
          <div className="settings-panel-title"><span><Building2 size={19}/></span><div><h2>Informasi Workspace</h2><p>Identitas yang digunakan di seluruh modul.</p></div></div>
          <dl className="settings-fields"><div><dt>Nama workspace</dt><dd>{workspace.name}</dd></div><div><dt>Kode workspace</dt><dd>{workspace.slug}</dd></div><div><dt>Akun aktif</dt><dd>{session.user.name} · {session.user.email}</dd></div></dl>
          <p className="settings-note">Informasi ini berasal dari sesi workspace aktif dan bersifat hanya-baca pada versi saat ini.</p>
        </article>
        <div className="settings-side-stack">
          <PolicyCard title="Pengaturan Operasional" description="Status kebijakan yang tersedia saat ini." icon={Package} entries={policyCards.operations} onNavigate={onNavigate}/>
          <PolicyCard title="Sinkronisasi & Integrasi" description={INTEGRATION_SUMMARY.detail} icon={Link2} entries={[{ title: "Kanal marketplace", detail: INTEGRATION_SUMMARY.label, icon: Link2, destination: "Marketplace & Toko", action: "Kelola kanal" }]} onNavigate={onNavigate}/>
          <PolicyCard title="Notifikasi" description="Pusat notifikasi workspace." icon={Bell} entries={[{ title: "Notifikasi operasional", detail: "Data notifikasi tersimpan belum tersedia.", icon: Bell, destination: "Laporan & Notifikasi", action: "Buka notifikasi" }]} onNavigate={onNavigate}/>
          <PolicyCard title="Keamanan" description="Ringkasan akses sesi dan role." icon={ShieldCheck} entries={policyCards.security} onNavigate={onNavigate}/>
        </div>
      </> : <>
        <article className="panel settings-panel settings-selected-panel">
          <div className="settings-panel-title"><span>{tab === "operations" ? <Package size={19}/> : tab === "security" ? <ShieldCheck size={19}/> : <Database size={19}/>}</span><div><h2>{activeTab.label}</h2><p>{tab === "operations" ? "Kebijakan operasional yang dapat ditinjau dari modul terkait." : tab === "security" ? "Status akses yang diketahui dari sesi saat ini." : "Pengaturan tambahan yang belum memiliki kontrol tersimpan."}</p></div></div>
          <div className="settings-policy-list">
            {(tab === "operations" ? policyCards.operations : tab === "security" ? policyCards.security : policyCards.other).map((entry) => <PolicyEntry key={entry.title} entry={entry} onNavigate={onNavigate}/>) }
          </div>
          <p className="settings-note">Informasi ditampilkan dari kemampuan yang tersedia. Pengubahan dan penyimpanan kebijakan belum didukung.</p>
        </article>
        <article className="panel settings-panel settings-guidance-panel"><div className="settings-panel-title"><span><ShieldCheck size={19}/></span><div><h2>Status implementasi</h2><p>Untuk menghindari status yang menyesatkan, nilai yang belum tersedia tidak dibuat sebagai angka simulasi.</p></div></div><div className="settings-status-summary"><span className="settings-summary-value">{tab === "operations" ? "Sebagian" : tab === "security" ? "Sesi aktif" : "Belum dikonfigurasi"}</span><span>{tab === "operations" ? "Beberapa kebijakan hanya berupa informasi dan belum dapat diubah." : tab === "security" ? `Role aktif: ${session.user.role}. Hak akses API diperiksa oleh server.` : "Retensi data dan preferensi tambahan belum tersimpan di aplikasi."}</span></div></article>
      </>}
    </div>

    <div className="settings-action-bar"><span>Pengaturan ini hanya-baca. Belum ada perubahan yang dapat disimpan.</span><div><button className="button-secondary" type="button" disabled>Batal</button><button className="button-primary" type="button" disabled>Simpan Perubahan</button></div></div>
  </section>;
}

function PolicyCard({ title, description, icon: Icon, entries, onNavigate }: { title: string; description: string; icon: typeof Package; entries: readonly { title: string; detail: string; icon: typeof Package; destination?: Page; action?: string }[]; onNavigate: (page: Page, reportTab?: "Laporan" | "Notifikasi") => void }) {
  return <article className="panel settings-panel settings-policy-card"><div className="settings-panel-title"><span><Icon size={18}/></span><div><h2>{title}</h2><p>{description}</p></div></div><div className="settings-policy-list">{entries.map((entry) => <PolicyEntry key={entry.title} entry={entry} onNavigate={onNavigate}/>)}</div></article>;
}

function PolicyEntry({ entry, onNavigate }: { entry: { title: string; detail: string; icon: typeof Package; destination?: Page; action?: string }; onNavigate: (page: Page, reportTab?: "Laporan" | "Notifikasi") => void }) {
  const Icon = entry.icon;
  return <div className="settings-policy-entry"><span className="settings-entry-icon"><Icon size={16}/></span><div><strong>{entry.title}</strong><p>{entry.detail}</p></div>{entry.destination && <button type="button" className="text-link" onClick={() => onNavigate(entry.destination!, entry.destination === "Laporan & Notifikasi" ? "Notifikasi" : undefined)}>{entry.action ?? "Buka"}<ArrowRight size={14}/></button>}</div>;
}
