"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import { AuthLayout } from "@/components/auth-layout";
import { GoogleAuthButton } from "@/components/google-auth-button";
import { APP_METADATA } from "@/lib/app-ui-config";
import "../login/login.css";

export default function RegisterPage() {
  const [name, setName] = useState(""); const [email, setEmail] = useState("");
  const [workspaceSlug, setWorkspaceSlug] = useState<string>(APP_METADATA.defaultWorkspaceCode);
  const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false); const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [submitted, setSubmitted] = useState(false);
  const [googleStatus, setGoogleStatus] = useState("");
  useEffect(() => { const timer = window.setTimeout(() => { const status = new URLSearchParams(window.location.search).get("status"); if (status) { setGoogleStatus(status); setSubmitted(status === "pending"); } }, 0); return () => window.clearTimeout(timer); }, []);
  const strength = useMemo(() => [password.length >= 12, /[a-z]/.test(password), /[A-Z]/.test(password), /\d/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length, [password]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (password !== confirm) { setError("Konfirmasi kata sandi belum sama."); return; }
    if (strength < 4) { setError("Kata sandi perlu minimal 12 karakter dan memuat kombinasi huruf, angka, atau simbol."); return; }
    if (!accepted) { setError("Centang persetujuan untuk mengajukan akses."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/v1/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, workspaceSlug, password, acceptedTerms: accepted }) });
      const result = await response.json().catch(() => null) as { message?: string } | null;
      if (!response.ok) { setError(result?.message ?? "Permintaan belum dapat dikirim. Periksa data dan coba lagi."); return; }
      setSubmitted(true);
    } catch { setError("Tidak dapat menghubungi server. Coba lagi setelah API berjalan."); }
    finally { setBusy(false); }
  }
  return <AuthLayout footer={<>Sudah punya akun? <Link href="/login">Masuk</Link></>}>
    <div className="login-card auth-card-register"><div className="login-lock"><UserPlus size={19}/></div><p className="eyebrow">AKSES WORKSPACE</p><h2>Buat akun</h2><p className="login-intro">Ajukan keanggotaan ke workspace. Administrator akan meninjau permintaan Anda.</p>
      {submitted ? <div className="auth-success" role="status"><strong>{googleStatus === "pending" ? "Akun Google menunggu persetujuan." : "Permintaan akses tercatat."}</strong><p>Akun baru berstatus menunggu persetujuan administrator dan belum dapat membuka data workspace. Setelah disetujui, masuk menggunakan Google atau akun yang Anda daftarkan.</p><Link className="button-primary login-submit auth-link-button" href="/login">Kembali ke Login</Link></div> : <>
        {googleStatus === "workspace-required" && <div className="auth-info" role="status">Google berhasil diverifikasi. Masukkan kode workspace yang ingin Anda ikuti untuk mengajukan akses.</div>}
        {error && <div className="login-error" role="alert">{error}</div>}
        <form onSubmit={submit} className="login-form"><label htmlFor="full-name">Nama lengkap</label><input id="full-name" autoComplete="name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama Anda"/>
          <label htmlFor="register-email">Email</label><input id="register-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@perusahaan.com"/>
          <label htmlFor="register-workspace">Kode workspace</label><input id="register-workspace" autoComplete="organization" required minLength={2} maxLength={64} value={workspaceSlug} onChange={(e) => setWorkspaceSlug(e.target.value)} placeholder={APP_METADATA.defaultWorkspaceCode}/>
          <div className="password-label"><label htmlFor="register-password">Kata sandi</label><button type="button" onClick={() => setVisible((v) => !v)}>{visible ? <EyeOff size={14}/> : <Eye size={14}/>} {visible ? "Sembunyikan" : "Lihat"}</button></div><input id="register-password" type={visible ? "text" : "password"} autoComplete="new-password" required minLength={12} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 12 karakter"/>
          <div className="password-strength" aria-label={`Kekuatan kata sandi ${strength} dari 5`}><span className={strength >= 4 ? "is-strong" : ""} style={{ width: `${strength * 20}%` }}/></div>
          <label htmlFor="confirm-password">Konfirmasi kata sandi</label><input id="confirm-password" type={visible ? "text" : "password"} autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Ulangi kata sandi"/>
          <label className="auth-consent"><input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)}/> Saya memahami akses akan menunggu persetujuan administrator.</label>
          <button type="submit" className="button-primary login-submit" disabled={busy}>{busy ? "Mengirim permintaan..." : "Ajukan akses"}</button>
        </form><div className="auth-divider"><span>atau</span></div><GoogleAuthButton workspaceSlug={workspaceSlug} action="Daftar"/>
      </>}
    </div>
  </AuthLayout>;
}
