"use client";

import { useEffect, useState } from "react";
import { LogoutButton } from "./logout-button";
import { Building2, KeyRound, Mail, ShieldCheck, UserRound } from "lucide-react";

const apiBase = "";
const roleNames: Record<string, string> = { owner: "Owner", admin: "Administrator", manager: "Manajer commerce", inventory_staff: "Staf inventaris", cs_supervisor: "Supervisor CS", agent: "Agen CS", analyst: "Analis", viewer: "Viewer" };
type Session = { user: { id: string; name: string; email: string; role: string }; workspace: { name: string; slug: string } };

export function ProfileApiPage({ notify }: { notify: (message: string) => void }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  useEffect(() => {
    let active = true;
    fetch(`${apiBase}/api/v1/auth/me`, { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Sesi login belum aktif. Masuk terlebih dahulu untuk melihat profil.");
        return response.json() as Promise<Session>;
      })
      .then((result) => { if (active) setSession(result); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Profil belum dapat dimuat."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <section className="user-profile-page"><p className="table-empty">Memuat profil akun...</p></section>;
  if (!session) return <section className="user-profile-page"><div className="user-profile-empty"><UserRound size={24}/><h1>Profil akun</h1><p>{error || "Masuk untuk melihat akun workspace."}</p><a className="button-primary" href="/login">Masuk ke workspace</a></div></section>;

  const initials = session.user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <section className="user-profile-page">
    <header className="page-heading"><div><div className="eyebrow">AKUN SAYA</div><h1>Profil pengguna<span className="heading-period">.</span></h1><p>Informasi akun yang sedang digunakan untuk masuk.</p></div><LogoutButton notify={notify}/></header>
    <article className="user-profile-card panel">
      <div className="user-profile-hero"><span className="user-profile-avatar">{initials}</span><div><span className="user-state is-active"><i/>Sesi aktif</span><h2>{session.user.name}</h2><p>{roleNames[session.user.role] ?? session.user.role}</p></div></div>
      <div className="user-profile-fields"><div><Mail size={16}/><span><small>Email login</small><strong>{session.user.email}</strong></span></div><div><Building2 size={16}/><span><small>Workspace</small><strong>{session.workspace.name}</strong></span></div><div><KeyRound size={16}/><span><small>Identitas workspace</small><strong>{session.workspace.slug}</strong></span></div><div><ShieldCheck size={16}/><span><small>Role</small><strong>{roleNames[session.user.role] ?? session.user.role}</strong></span></div></div>
      <div className="user-profile-note"><ShieldCheck size={16}/><span>Informasi profil saat ini hanya dapat dilihat. Perubahan kata sandi dan edit profil belum tersedia di aplikasi.</span></div>
    </article>
  </section>;
}
