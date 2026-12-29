"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { APP_METADATA, COPYRIGHT_TEXT } from "@/lib/app-ui-config";
import { GoogleAuthButton } from "@/components/google-auth-button";
import "./login.css";

export default function LoginPage() {
  const router = useRouter();
  const [workspaceSlug, setWorkspaceSlug] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/v1/auth/login", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceSlug: workspaceSlug.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { message?: string } | null;
        setError(response.status === 401 && payload?.message?.includes("menunggu persetujuan")
          ? payload.message
          : response.status === 401
            ? `Workspace, email, atau kata sandi tidak sesuai. Kode awal: ${APP_METADATA.defaultWorkspaceCode}.`
            : payload?.message ?? `Layanan login memberi respons ${response.status}.`);
        return;
      }

      // Confirm that the browser received and returned its HttpOnly session cookie before navigating.
      const session = await fetch("/api/v1/auth/me", { credentials: "include", cache: "no-store" });
      if (!session.ok) {
        setError("Login diterima, tetapi sesi browser belum terbaca. Muat ulang halaman dan coba lagi; bila tetap terjadi, periksa cookie localhost.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi API. Pastikan pnpm dev masih berjalan dan buka http://localhost:3000.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-aside">
        <Link href="/login" className="login-brand"><Image src="/brand/Logo-IPTEKNESIA-putih.png" alt="IPTEKNESIA Kreasi Digital" width={240} height={64} priority /></Link>
        <div className="login-aside-copy">
          <span className="eyebrow">OMNICHANNEL MANAGEMENT</span>
          <h1>Satu dashboard untuk seluruh marketplace.</h1>
          <p>Kelola penjualan, persediaan, dan layanan pelanggan dalam satu ruang kerja.</p>
          <div className="login-channel-list" aria-label="Kanal marketplace">
            {[["Shopee", "/brand/channels/shopee.svg"], ["Tokopedia", "/brand/channels/tokopedia.png"], ["TikTok Shop", "/brand/channels/tiktok-shop.svg"], ["Blibli", "/brand/channels/blibli.png"]].map(([name, image]) => <span key={name}><Image src={image} alt="" width={22} height={22} />{name}</span>)}
          </div>
          <div className="login-illustration" aria-label="Ilustrasi dashboard penjualan demo dengan tren dan metrik produk">
            <div className="login-illustration-window">
              <div className="illustration-bar"><i/><i/><i/></div>
              <div className="illustration-content"><div className="illustration-chart"><div className="illustration-chart-heading"><span>Ringkasan penjualan</span><small className="illustration-demo-badge">DATA DEMO</small></div><small className="illustration-caption">Tren 7 hari terakhir · ilustrasi</small><svg aria-hidden="true" viewBox="0 0 260 88" preserveAspectRatio="none"><path d="M0 75 L42 61 L76 66 L115 39 L150 45 L190 20 L224 26 L260 4" fill="none" stroke="#2477b3" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"/></svg><div className="illustration-chart-axis"><span>7 hari lalu</span><span>Hari ini</span></div></div><div className="illustration-tiles">
                <div><small>Penjualan</small><strong>Rp12.450.000</strong></div>
                <div><small>Pesanan</small><strong>86</strong></div>
                <div><small>Unit terjual</small><strong>124</strong></div>
              </div></div>
            </div>
          </div>
        </div>
        <footer className="login-aside-copyright">{COPYRIGHT_TEXT}</footer>
      </section>
      <section className="login-main">
        <div className="login-back"><LockKeyhole size={15} /> Akses akun workspace</div>
        <div className="login-card">
          <div className="login-lock"><LockKeyhole size={19} /></div><p className="eyebrow">SELAMAT DATANG</p><h2>Selamat datang kembali</h2><p className="login-intro">Masuk ke akun workspace Anda untuk melanjutkan.</p>
          {error && <div className="login-error" role="alert">{error}</div>}
          <form onSubmit={submit} className="login-form">
            <label htmlFor="workspace">Kode workspace</label>
            <input id="workspace" autoComplete="organization" required minLength={2} maxLength={64} value={workspaceSlug} onChange={(event) => setWorkspaceSlug(event.target.value)} placeholder={APP_METADATA.defaultWorkspaceCode} />
            <label htmlFor="email">Email</label><input id="email" type="email" autoComplete="username" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@perusahaan.com" />
            <div className="password-label"><label htmlFor="password">Kata sandi</label><Link href="/forgot-password">Lupa kata sandi?</Link><button type="button" onClick={() => setVisible((current) => !current)}>{visible ? <EyeOff size={14} /> : <Eye size={14} />} {visible ? "Sembunyikan" : "Lihat"}</button></div>
            <input id="password" type={visible ? "text" : "password"} autoComplete="current-password" required maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan kata sandi" />
            <button type="submit" className="button-primary login-submit" disabled={busy}>{busy ? "Memeriksa..." : "Masuk"} {!busy && <ArrowRight size={15} />}</button>
          </form>
          <div className="auth-divider"><span>atau</span></div>
          <GoogleAuthButton workspaceSlug={workspaceSlug} action="Masuk"/>
          <div className="login-security"><LockKeyhole size={14} /><span>Sesi dilindungi dan dikelola secara aman oleh server.</span></div>
        </div>
        <div className="login-footer">Belum punya akses? <Link href="/register">Ajukan akses workspace</Link></div>
      </section>
    </main>
  );
}
