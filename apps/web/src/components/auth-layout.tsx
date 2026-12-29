import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { COPYRIGHT_TEXT } from "@/lib/app-ui-config";

export function AuthLayout({ children, footer, backLabel }: { children: ReactNode; footer: ReactNode; backLabel?: string }) {
  return <main className="login-page">
    <section className="login-aside">
      <Link href="/login" className="login-brand"><Image src="/brand/Logo-IPTEKNESIA-putih.png" alt="IPTEKNESIA Kreasi Digital" width={240} height={64} priority /></Link>
      <div className="login-aside-copy">
        <span className="eyebrow">OMNICHANNEL MANAGEMENT</span>
        <h1>Satu dashboard untuk seluruh marketplace.</h1>
        <p>Kelola penjualan, persediaan, dan layanan pelanggan dalam satu ruang kerja.</p>
        <div className="login-channel-list" aria-label="Kanal marketplace">
          {[['Shopee', '/brand/channels/shopee.svg'], ['Tokopedia', '/brand/channels/tokopedia.png'], ['TikTok Shop', '/brand/channels/tiktok-shop.svg'], ['Blibli', '/brand/channels/blibli.png']].map(([name, image]) => <span key={name}><Image src={image} alt="" width={22} height={22} />{name}</span>)}
        </div>
        <div className="login-illustration" aria-label="Ilustrasi dashboard penjualan demo dengan tren dan metrik produk">
          <div className="login-illustration-window"><div className="illustration-bar"><i/><i/><i/></div>
            <div className="illustration-content"><div className="illustration-chart"><div className="illustration-chart-heading"><span>Ringkasan penjualan</span><small className="illustration-demo-badge">DATA DEMO</small></div><small className="illustration-caption">Tren 7 hari terakhir · ilustrasi</small><svg aria-hidden="true" viewBox="0 0 260 88" preserveAspectRatio="none"><path d="M0 75 L42 61 L76 66 L115 39 L150 45 L190 20 L224 26 L260 4" fill="none" stroke="#2477b3" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"/></svg><div className="illustration-chart-axis"><span>7 hari lalu</span><span>Hari ini</span></div></div>
              <div className="illustration-tiles"><div><small>Penjualan</small><strong>Rp12.450.000</strong></div><div><small>Pesanan</small><strong>86</strong></div><div><small>Unit terjual</small><strong>124</strong></div></div>
            </div>
          </div>
        </div>
      </div>
      <footer className="login-aside-copyright">{COPYRIGHT_TEXT}</footer>
    </section>
    <section className="login-main">
      <div className="login-back"><LockKeyhole size={15}/> {backLabel ?? "Akses akun workspace"}</div>
      {children}
      <div className="login-footer">{footer}</div>
    </section>
  </main>;
}
