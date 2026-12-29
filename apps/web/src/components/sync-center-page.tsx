"use client";

import { useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, Clock3, RefreshCw } from "lucide-react";
import { INTEGRATION_SUMMARY } from "@/lib/app-ui-config";
import { channels } from "@/lib/demo-data";

export function SyncCenterPage() {
  const [tab, setTab] = useState<"Ringkasan" | "Riwayat proses" | "Konflik">("Ringkasan");
  return <section className="service-workspace">
    <header className="page-heading"><div><div className="eyebrow">KANAL &amp; PEMANTAUAN</div><h1>Sync Center<span className="heading-period">.</span></h1><p>Pantau proses pemindahan data dan konflik sinkronisasi antar sumber.</p></div><span className="source-pill">{INTEGRATION_SUMMARY.liveEnabled ? "KANAL LIVE TERSEDIA" : "BELUM ADA PROSES LIVE"}</span></header>
    <div className="service-metric-grid sync-metrics">
      <article className="panel service-metric"><span><Activity size={19}/></span><div><small>Proses sinkronisasi aktif</small><strong>Belum berjalan</strong></div></article>
      <article className="panel service-metric"><span><CheckCircle2 size={19}/></span><div><small>Proses selesai</small><strong>Belum ada data</strong></div></article>
      <article className="panel service-metric"><span><AlertTriangle size={19}/></span><div><small>Konflik tercatat</small><strong>Belum tersedia</strong></div></article>
      <article className="panel service-metric"><span><Clock3 size={19}/></span><div><small>Sinkronisasi terakhir</small><strong className="sync-text-value">Belum tersedia</strong></div></article>
    </div>
    <div className="service-tabs" role="tablist" aria-label="Pemantauan sinkronisasi">{(["Ringkasan", "Riwayat proses", "Konflik"] as const).map((item) => <button key={item} role="tab" aria-selected={tab === item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>
    {tab === "Ringkasan" ? <>
      <div className="sync-overview-grid">
        <article className="panel service-panel"><div className="service-panel-title"><Activity size={19}/><div><h2>Alur sinkronisasi</h2><p>Langkah yang digunakan setelah konektor kanal dikonfigurasi.</p></div></div><ol className="sync-steps"><li><span>1</span><div><strong>Ambil perubahan</strong><small>Data diambil dari konektor dengan izin yang telah diverifikasi.</small></div></li><li><span>2</span><div><strong>Validasi dan pemetaan</strong><small>Identitas listing dicocokkan dengan Master SKU workspace.</small></div></li><li><span>3</span><div><strong>Simpan dan catat hasil</strong><small>Ringkasan proses serta konflik disimpan untuk ditinjau.</small></div></li></ol></article>
        <aside className="panel service-panel"><h2>Status saat ini</h2><p>{INTEGRATION_SUMMARY.label}. Belum ada sinkronisasi marketplace yang berjalan. Data ini adalah status konfigurasi, bukan riwayat proses.</p><div className="sync-status-summary"><span>Mode data</span><strong>Workspace + data demo terpisah</strong><span>Penulisan ke marketplace</span><strong>Tidak aktif</strong></div></aside>
      </div>
      <section className="panel sync-channel-panel"><div className="panel-header"><div><h2>Kanal yang dipantau</h2><p>Status berdasarkan konfigurasi aplikasi; bukan hasil koneksi live.</p></div><span className="source-pill">STATUS KONFIGURASI</span></div><div className="sync-channel-grid">{channels.map((channel) => <article className="sync-channel-card" key={channel.channel}><div><strong>{channel.displayName}</strong><span className={`sync-channel-state ${channel.connection === "mock_only" ? "demo" : "unverified"}`}>{channel.connection === "mock_only" ? "Data simulasi" : "Belum diverifikasi"}</span></div><p>{channel.note}</p><small>Pesanan, stok, dan chat belum memiliki proses live.</small></article>)}</div></section>
    </> : <article className="panel service-panel sync-empty"><span>{tab === "Konflik" ? <AlertTriangle size={21}/> : <RefreshCw size={21}/>}</span><h2>{tab === "Konflik" ? "Belum ada konflik tercatat" : "Belum ada riwayat sinkronisasi"}</h2><p>{tab === "Konflik" ? "Tidak ada data konflik tersimpan. Konflik hanya akan muncul setelah sinkronisasi nyata membandingkan data kanal dengan Master SKU." : "Belum ada proses nyata yang selesai atau gagal. Status konfigurasi kanal tidak dicatat sebagai riwayat sinkronisasi."}</p><span className="source-pill">DATA WORKSPACE</span></article>}
  </section>;
}
