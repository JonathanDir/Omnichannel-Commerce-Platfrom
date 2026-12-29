"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { AuthLayout } from "@/components/auth-layout";
import "../login/login.css";

export default function ResetPasswordPage() {
  const [token, setToken] = useState(""); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [done, setDone] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      const received = fragment.get("token") ?? "";
      setToken(received);
      if (received) window.history.replaceState(null, "", window.location.pathname);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    if (!token) { setError("Tautan reset tidak ditemukan. Minta tautan baru dari halaman lupa kata sandi."); return; }
    if (password !== confirm) { setError("Konfirmasi kata sandi belum sama."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/v1/auth/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
      const result = await response.json().catch(() => null) as { message?: string } | null;
      if (!response.ok) { setError(result?.message ?? "Tautan reset tidak dapat digunakan."); return; }
      setDone(true);
    } catch { setError("Tidak dapat menghubungi server. Coba lagi nanti."); }
    finally { setBusy(false); }
  }
  return <AuthLayout backLabel="Pengaturan ulang kata sandi" footer={<Link href="/login">Kembali ke Login</Link>}>
    <div className="login-card"><div className="login-lock"><KeyRound size={19}/></div><p className="eyebrow">KEAMANAN AKUN</p><h2>Atur ulang kata sandi</h2><p className="login-intro">Buat kata sandi baru untuk akun workspace Anda.</p>
      {error && <div className="login-error" role="alert">{error}</div>}
      {done ? <div className="auth-success" role="status"><strong>Kata sandi berhasil diperbarui.</strong><p>Sesi sebelumnya telah dikeluarkan. Silakan masuk kembali dengan kata sandi baru.</p><Link className="button-primary login-submit auth-link-button" href="/login">Masuk</Link></div> : <form onSubmit={submit} className="login-form"><div className="password-label"><label htmlFor="new-password">Kata sandi baru</label><button type="button" onClick={() => setVisible((v) => !v)}>{visible ? <EyeOff size={14}/> : <Eye size={14}/>} {visible ? "Sembunyikan" : "Lihat"}</button></div><input id="new-password" type={visible ? "text" : "password"} autoComplete="new-password" required minLength={12} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimal 12 karakter"/><label htmlFor="confirm-new-password">Konfirmasi kata sandi</label><input id="confirm-new-password" type={visible ? "text" : "password"} autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Ulangi kata sandi"/><p className="login-field-hint">Gunakan minimal 12 karakter dengan campuran huruf, angka, atau simbol.</p><button type="submit" className="button-primary login-submit" disabled={busy}>{busy ? "Menyimpan..." : "Simpan kata sandi baru"}</button></form>}
    </div>
  </AuthLayout>;
}
