"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { AuthLayout } from "@/components/auth-layout";
import "../login/login.css";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState(""); const [workspaceSlug, setWorkspaceSlug] = useState("");
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [sent, setSent] = useState(false); const [cooldown, setCooldown] = useState(0);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/v1/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, ...(workspaceSlug.trim() ? { workspaceSlug: workspaceSlug.trim() } : {}) }) });
      const result = await response.json().catch(() => null) as { message?: string } | null;
      if (!response.ok) { setError(result?.message ?? "Tautan belum dapat dikirim. Coba lagi nanti."); return; }
      setSent(true); setCooldown(60);
      const timer = window.setInterval(() => setCooldown((value) => { if (value <= 1) { window.clearInterval(timer); return 0; } return value - 1; }), 1000);
    } catch { setError("Tidak dapat menghubungi server. Coba lagi setelah API berjalan."); }
    finally { setBusy(false); }
  }
  return <AuthLayout backLabel="Pemulihan akun" footer={<Link href="/login">Kembali ke Login</Link>}>
    <div className="login-card"><div className="login-lock"><Mail size={19}/></div><p className="eyebrow">PEMULIHAN AKUN</p><h2>Lupa kata sandi?</h2><p className="login-intro">Masukkan email. Jika akun yang cocok tersedia, kami akan mengirim tautan untuk mengatur ulang kata sandi.</p>
      {error && <div className="login-error" role="alert">{error}</div>}
      {sent ? <div className="auth-success" role="status"><strong>Permintaan diproses.</strong><p>Periksa kotak masuk dan folder spam. Demi keamanan, pesan ini tidak mengonfirmasi apakah email terdaftar.</p><button type="button" className="button-primary login-submit" disabled={cooldown > 0} onClick={() => setSent(false)}>{cooldown ? `Kirim ulang dalam ${cooldown} detik` : "Kirim ulang tautan"}</button></div> : <form onSubmit={submit} className="login-form"><label htmlFor="forgot-email">Email</label><input id="forgot-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@perusahaan.com"/><label htmlFor="forgot-workspace">Kode workspace <small>(opsional)</small></label><input id="forgot-workspace" autoComplete="organization" maxLength={64} value={workspaceSlug} onChange={(e) => setWorkspaceSlug(e.target.value)} placeholder="ipteknesia"/><button type="submit" className="button-primary login-submit" disabled={busy}>{busy ? "Mengirim..." : "Kirim tautan reset"}</button></form>}
      <Link className="auth-back-link" href="/login"><ArrowLeft size={15}/> Kembali ke Login</Link>
    </div>
  </AuthLayout>;
}
