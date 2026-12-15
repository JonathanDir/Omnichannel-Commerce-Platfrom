"use client";

import { FormEvent, useEffect, useState } from "react";
import { Plus, ShieldCheck, UserRound, X } from "lucide-react";

const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
type TeamMember = { id: string; name: string; email: string; role: string; active: boolean; createdAt?: string };
const roleNames: Record<string, string> = { OWNER: "Owner", ADMIN: "Administrator", MANAGER: "Manajer commerce", INVENTORY_STAFF: "Staf inventaris", CS_SUPERVISOR: "Supervisor CS", AGENT: "Agen CS", ANALYST: "Analis", VIEWER: "Viewer" };

export function TeamApiPage({ notify }: { notify: (message: string) => void }) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("AGENT");

  async function load() {
    const me = await fetch(`${apiBase}/api/v1/auth/me`, { credentials: "include", cache: "no-store" });
    if (!me.ok) { setError("Masuk ke workspace untuk mengelola anggota."); setLoading(false); return; }
    const current = await me.json() as { user: { role: string } };
    setCanManage(["owner", "admin"].includes(current.user.role));
    const response = await fetch(`${apiBase}/api/v1/users`, { credentials: "include", cache: "no-store" });
    if (!response.ok) { setError(response.status === 403 ? "Daftar anggota hanya dapat dilihat owner/admin." : "Anggota workspace belum dapat dimuat."); setLoading(false); return; }
    const result = await response.json() as { data: TeamMember[] };
    setMembers(result.data); setLoading(false); setError("");
  }

  // Initial network load synchronizes the team list with the API.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load().catch(() => { setError("Tidak dapat terhubung ke API."); setLoading(false); }); }, []);

  async function createMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const response = await fetch(`${apiBase}/api/v1/users`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, password, role }) });
    if (!response.ok) { setError(response.status === 409 ? "Email sudah dipakai di workspace ini." : "Anggota tidak dapat dibuat. Periksa akses dan kata sandi."); return; }
    setCreateOpen(false); setName(""); setEmail(""); setPassword(""); setRole("AGENT"); await load(); notify("Akun anggota berhasil dibuat.");
  }

  async function toggleActive(member: TeamMember) {
    const response = await fetch(`${apiBase}/api/v1/users/${encodeURIComponent(member.id)}/active`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !member.active }) });
    if (!response.ok) { setError("Status anggota tidak dapat diubah. Pastikan tidak menonaktifkan owner terakhir."); return; }
    await load();
  }

  return <>
    <div className="page-heading"><div><div className="eyebrow">PENGATURAN WORKSPACE</div><h1>Anggota tim<span className="heading-period">.</span></h1><p>Kelola akun dan peran anggota workspace ini.</p></div>{canManage && <button className="button-primary" onClick={() => setCreateOpen(true)}><Plus size={15}/> Tambah anggota</button>}</div>
    <div className="inbox-notice"><ShieldCheck size={16}/><span><strong>Akses berdasarkan peran.</strong> Setiap akun hanya berlaku pada workspace yang sama. Kata sandi disimpan dalam bentuk hash.</span></div>
    {error && <div className="inbox-error" role="status">{error}</div>}
    <div className="panel standalone-panel"><div className="panel-header"><div><h2>Daftar anggota</h2><p>{members.length} akun pada workspace</p></div></div>{loading ? <p className="table-empty">Memuat anggota…</p> : <div className="table-scroll"><table className="orders-table"><thead><tr><th>ANGGOTA</th><th>PERAN</th><th>STATUS</th>{canManage && <th>AKSI</th>}</tr></thead><tbody>{members.map((member) => <tr key={member.id}><td><span className="customer-cell"><i><UserRound size={14}/></i><span><strong>{member.name}</strong><small>{member.email}</small></span></span></td><td>{roleNames[member.role] ?? member.role}</td><td><span className={`order-status ${member.active ? "status-paid" : "status-cancelled"}`}>{member.active ? "Aktif" : "Nonaktif"}</span></td>{canManage && <td><button className="text-link" onClick={() => void toggleActive(member)}>{member.active ? "Nonaktifkan" : "Aktifkan"}</button></td>}</tr>)}</tbody></table>{members.length === 0 && <p className="table-empty">Belum ada anggota yang terdaftar.</p>}</div>}</div>
    {createOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false); }}><section className="help-modal stock-adjust-modal"><button className="icon-button modal-close" aria-label="Tutup" onClick={() => setCreateOpen(false)}><X size={18}/></button><p className="eyebrow">AKUN WORKSPACE</p><h2>Tambah anggota</h2><form className="stock-adjust-form" onSubmit={createMember}><label>Nama<input required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)}/></label><label>Email<input type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)}/></label><label>Kata sandi sementara<input type="password" required minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password"/></label><label>Peran<select value={role} onChange={(event) => setRole(event.target.value)}>{Object.entries(roleNames).filter(([value]) => value !== "OWNER").map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>{error && <div className="inbox-error">{error}</div>}<button className="button-primary">Buat akun</button></form></section></div>}
  </>;
}
