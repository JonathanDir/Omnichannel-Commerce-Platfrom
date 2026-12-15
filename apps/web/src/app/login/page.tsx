"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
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
      const api = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
      const response = await fetch(`${api}/api/v1/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceSlug, email, password }),
      });
      if (!response.ok) {
        setError(response.status === 401 ? "Workspace, email, atau kata sandi tidak sesuai." : "Layanan masuk belum tersedia. Periksa apakah API dan database lokal aktif.");
        return;
      }
      router.push("/");
    } catch {
      setError("Tidak dapat menghubungi API. Pastikan layanan lokal sudah berjalan.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="login-page"><section className="login-aside"><Link href="/" className="login-brand"><span className="login-brand-logo-frame"><Image src="/brand/ipteknesia-kreasi-digital.png" alt="IPTEKNESIA Kreasi Digital" width={190} height={51}/></span></Link><div className="login-aside-copy"><span className="eyebrow">SATU RUANG KERJA UNTUK BISNISMU</span><h1>Kelola commerce<br/>dengan lebih tenang.</h1><p>Satukan operasional toko dan layanan pelanggan dalam alur kerja yang lebih jelas.</p><div className="login-aside-lines"><span/><span/><span/></div></div><div className="login-aside-foot">IPTEKNESIA Digital <span>·</span> Commerce Desk</div></section><section className="login-main"><Link href="/" className="login-back"><ArrowLeft size={15}/> Kembali ke pratinjau</Link><div className="login-card"><div className="login-lock"><LockKeyhole size={19}/></div><p className="eyebrow">SELAMAT DATANG</p><h2>Masuk ke workspace</h2><p className="login-intro">Gunakan akun yang sudah disiapkan oleh administrator workspace.</p>{error && <div className="login-error" role="alert">{error}</div>}<form onSubmit={submit} className="login-form"><label htmlFor="workspace">ID workspace</label><input id="workspace" autoComplete="organization" required minLength={2} maxLength={64} value={workspaceSlug} onChange={(event) => setWorkspaceSlug(event.target.value)} placeholder="contoh: nuansa-living"/><label htmlFor="email">Email</label><input id="email" type="email" autoComplete="username" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@perusahaan.com"/><div className="password-label"><label htmlFor="password">Kata sandi</label><button type="button" onClick={() => setVisible((current) => !current)}>{visible ? <EyeOff size={14}/> : <Eye size={14}/>} {visible ? "Sembunyikan" : "Lihat"}</button></div><input id="password" type={visible ? "text" : "password"} autoComplete="current-password" required maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan kata sandi"/><button type="submit" className="button-primary login-submit" disabled={busy}>{busy ? "Memeriksa..." : "Masuk"} {!busy && <ArrowRight size={15}/>}</button></form><div className="login-security"><LockKeyhole size={14}/><span>Sesi dilindungi dan dikelola secara aman oleh server.</span></div></div><div className="login-footer">Akun dibuat oleh administrator workspace. <button onClick={() => setError("Hubungi administrator workspace untuk meminta akses atau reset kata sandi.")}>Butuh bantuan?</button></div></section></main>;
}
