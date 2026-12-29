"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Check, CheckCircle2, Circle, Mail, Plus, Search, ShieldCheck, UserCog, UserRound, Users, X } from "lucide-react";
import { PAGE_CONFIG, PAGE_LABELS } from "@/lib/app-ui-config";

const apiBase = "";
type TeamMember = { id: string; name: string; email: string; role: string; active: boolean; approvalStatus?: "PENDING" | "APPROVED" | "REJECTED"; createdAt?: string };
type RoleDefinition = { code: string; label: string; description: string; actions: string[] };
type CurrentUser = { user: { id: string; name: string; role: string }; workspace: { name: string; slug: string } };
type Tab = "accounts" | "roles";

const statusLabels = { all: "Semua status", active: "Aktif", inactive: "Nonaktif", pending: "Menunggu persetujuan" } as const;

export function TeamApiPage({ notify }: { notify: (message: string) => void }) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [roles, setRoles] = useState<RoleDefinition[]>([]);
  const [currentUser, setCurrentUser] = useState<CurrentUser["user"] | null>(null);
  const [workspaceSlug, setWorkspaceSlug] = useState("");
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("accounts");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive" | "pending">("all");
  const [selectedId, setSelectedId] = useState("");
  const [roleDraft, setRoleDraft] = useState<{ memberId: string; role: string } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [profileDraft, setProfileDraft] = useState<{ memberId: string; name: string } | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newRole, setNewRole] = useState("AGENT");

  const filteredMembers = useMemo(() => members.filter((member) => {
    const query = search.trim().toLowerCase();
    return (!query || `${member.name} ${member.email}`.toLowerCase().includes(query))
      && (roleFilter === "all" || member.role === roleFilter)
      && (statusFilter === "all" || (statusFilter === "pending" ? member.approvalStatus === "PENDING" : statusFilter === "active" ? member.active : !member.active && member.approvalStatus !== "PENDING"));
  }), [members, roleFilter, search, statusFilter]);
  const selected = members.find((member) => member.id === selectedId) ?? filteredMembers[0] ?? null;
  const activeCount = members.filter((member) => member.active).length;
  const inactiveCount = members.length - activeCount;
  const activeRoleCount = new Set(members.filter((member) => member.active).map((member) => member.role)).size;
  const selectedRole = roles.find((item) => item.code === selected?.role);
  const draftRole = selected && roleDraft?.memberId === selected.id ? roleDraft.role : selected?.role ?? "";
  const assignableRoles = roles.filter((item) => item.code !== "OWNER" || currentUser?.role === "owner");

  async function load() {
    setLoading(true);
    const meResponse = await fetch(`${apiBase}/api/v1/auth/me`, { credentials: "include", cache: "no-store" });
    if (!meResponse.ok) {
      setError("Silakan masuk dengan akun workspace untuk mengelola pengguna.");
      setLoading(false);
      return;
    }
    const me = await meResponse.json() as CurrentUser;
    setCurrentUser(me.user);
    setWorkspaceSlug(me.workspace.slug);
    setCanManage(["owner", "admin"].includes(me.user.role));
    const [usersResponse, rolesResponse] = await Promise.all([
      fetch(`${apiBase}/api/v1/users`, { credentials: "include", cache: "no-store" }),
      fetch(`${apiBase}/api/v1/users/roles`, { credentials: "include", cache: "no-store" }),
    ]);
    if (!usersResponse.ok || !rolesResponse.ok) {
      setError(usersResponse.status === 403 ? "Daftar pengguna hanya dapat dilihat owner atau admin." : "Data pengguna belum dapat dimuat.");
      setLoading(false);
      return;
    }
    const [userResult, roleResult] = await Promise.all([usersResponse.json(), rolesResponse.json()]) as [{ data: TeamMember[] }, { data: RoleDefinition[] }];
    setMembers(userResult.data);
    setRoles(roleResult.data);
    setSelectedId((prior) => userResult.data.some((member) => member.id === prior) ? prior : userResult.data[0]?.id ?? "");
    setError("");
    setLoading(false);
  }

  // Initial network load synchronizes the user list with the authenticated workspace.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load().catch(() => { setError("Tidak dapat terhubung ke API workspace."); setLoading(false); });
  }, []);

  async function createMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`${apiBase}/api/v1/users`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, password, role: newRole }) });
      if (!response.ok) {
        setError(response.status === 409 ? "Email sudah digunakan di workspace ini." : "Akun tidak dapat dibuat. Periksa akses dan kata sandi.");
        return;
      }
      const created = await response.json() as TeamMember;
      setCreateOpen(false);
      setName(""); setEmail(""); setPassword(""); setNewRole("AGENT");
      await load();
      setSelectedId(created.id);
      notify(`Akun dibuat. Untuk login, gunakan workspace ${workspaceSlug}, email, dan kata sandi awal.`);
    } catch {
      setError("Tidak dapat terhubung ke API workspace.");
    } finally { setSaving(false); }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || profileDraft?.memberId !== selected.id) return;
    const updatedName = profileDraft.name.trim();
    if (updatedName.length < 2) { setError("Nama minimal 2 karakter."); return; }
    setSaving(true); setError("");
    try {
      const response = await fetch(`${apiBase}/api/v1/users/${encodeURIComponent(selected.id)}/profile`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: updatedName }) });
      if (!response.ok) { setError("Profil tidak dapat disimpan. Periksa akses atau coba kembali."); return; }
      await load();
      setProfileDraft(null);
      notify("Nama profil berhasil diperbarui.");
    } catch { setError("Profil tidak dapat diperbarui karena API tidak dapat dijangkau."); }
    finally { setSaving(false); }
  }

  async function saveRole() {
    if (!selected || draftRole === selected.role) return;
    setSaving(true); setError("");
    try {
      const response = await fetch(`${apiBase}/api/v1/users/${encodeURIComponent(selected.id)}/role`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: draftRole }) });
      if (!response.ok) { setError("Perubahan role ditolak. Pastikan akun memiliki izin dan owner terakhir tetap aktif."); return; }
      await load();
      setRoleDraft(null);
      notify("Role pengguna diperbarui dan tercatat di audit log.");
    } catch { setError("Role tidak dapat diperbarui karena API tidak dapat dijangkau."); }
    finally { setSaving(false); }
  }

  async function toggleActive(member: TeamMember) {
    setSaving(true); setError("");
    try {
      const response = await fetch(`${apiBase}/api/v1/users/${encodeURIComponent(member.id)}/active`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !member.active }) });
      if (!response.ok) { setError("Status akun tidak dapat diubah. Akun owner terakhir harus tetap aktif."); return; }
      await load();
      notify(member.active ? "Akun dinonaktifkan dan perubahan tercatat." : "Akun diaktifkan kembali.");
    } catch { setError("Status akun tidak dapat diperbarui karena API tidak dapat dijangkau."); }
    finally { setSaving(false); }
  }

  async function reviewAccess(member: TeamMember, status: "APPROVED" | "REJECTED") {
    setSaving(true); setError("");
    try {
      const response = await fetch(`${apiBase}/api/v1/users/${encodeURIComponent(member.id)}/approval`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      if (!response.ok) { setError("Permintaan akses tidak dapat diperbarui. Muat ulang daftar dan coba lagi."); return; }
      await load();
      notify(status === "APPROVED" ? "Akses disetujui. Pengguna dapat login sebagai Viewer." : "Permintaan akses ditolak.");
    } catch { setError("Tidak dapat menghubungi API workspace."); }
    finally { setSaving(false); }
  }

  return <section className="user-admin-page">
    <header className="user-admin-heading">
      <div><div className="eyebrow">{PAGE_CONFIG["Manajemen User"].group}</div><h1>{PAGE_LABELS["Manajemen User"]}</h1><p>Kelola akun login workspace dan peran akses operasional.</p></div>
      {canManage && <button className="button-primary" onClick={() => { setError(""); setCreateOpen(true); }}><Plus size={15}/> Buat akun pengguna</button>}
    </header>
    <div className="user-admin-notice"><ShieldCheck size={17}/><span><strong>Permintaan akses publik menunggu persetujuan.</strong> Workspace: <b>{workspaceSlug || "memuat..."}</b>. Akun yang dibuat admin aktif sesuai role; pendaftaran mandiri dimulai sebagai Viewer nonaktif sampai disetujui. Perubahan dicatat di Audit Log.</span></div>
    {error && <div className="inbox-error" role="status">{error}</div>}

    <div className="user-stat-grid">
      <article><span className="user-stat-icon user-tone-blue"><Users size={18}/></span><div><small>Total pengguna</small><strong>{loading ? "—" : members.length}</strong></div></article>
      <article><span className="user-stat-icon user-tone-green"><CheckCircle2 size={18}/></span><div><small>Pengguna aktif</small><strong>{loading ? "—" : activeCount}</strong></div></article>
      <article><span className="user-stat-icon user-tone-amber"><Circle size={18}/></span><div><small>Akun nonaktif</small><strong>{loading ? "—" : inactiveCount}</strong></div></article>
      <article><span className="user-stat-icon user-tone-violet"><UserCog size={18}/></span><div><small>Peran digunakan</small><strong>{loading ? "—" : activeRoleCount}</strong></div></article>
    </div>

    <div className="user-admin-tabs" role="tablist" aria-label="Manajemen pengguna">
      <button role="tab" aria-selected={tab === "accounts"} className={tab === "accounts" ? "is-active" : ""} onClick={() => setTab("accounts")}><Users size={14}/> {PAGE_LABELS["Manajemen User"]}</button>
      <button role="tab" aria-selected={tab === "roles"} className={tab === "roles" ? "is-active" : ""} onClick={() => setTab("roles")}><ShieldCheck size={14}/> Peran & Akses</button>
      <span className="user-admin-tab-note">Peran bawaan · akses diterapkan oleh API</span>
    </div>

    {tab === "accounts" ? <div className="user-admin-workspace">
      <section className="user-list-panel panel">
        <div className="user-panel-heading"><div><h2>Daftar pengguna workspace</h2><p>{loading ? "Memuat akun..." : `${filteredMembers.length} dari ${members.length} akun`}</p></div>{canManage && <button className="button-secondary" onClick={() => setCreateOpen(true)}><Plus size={14}/> Buat akun</button>}</div>
        <div className="user-filters">
          <label className="user-search"><Search size={15}/><input aria-label="Cari nama atau email pengguna" placeholder="Cari nama atau email" value={search} onChange={(event) => setSearch(event.target.value)}/></label>
          <label className="user-select"><span>Peran</span><select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="all">Semua peran</option>{roles.map((item) => <option value={item.code} key={item.code}>{item.label}</option>)}</select></label>
          <label className="user-select"><span>Status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>{Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        </div>
        {loading ? <p className="table-empty">Memuat pengguna workspace...</p> : filteredMembers.length ? <div className="user-table-wrap"><table className="user-table"><thead><tr><th>Pengguna</th><th>Peran</th><th>Status</th><th>Akun dibuat</th></tr></thead><tbody>{filteredMembers.map((member) => <tr key={member.id} className={selected?.id === member.id ? "is-selected" : ""} onClick={() => setSelectedId(member.id)}><td><span className="user-table-person"><i>{member.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</i><span><strong>{member.name}</strong><small><Mail size={11}/>{member.email}</small></span></span></td><td><span className={`user-role-chip role-${member.role.toLowerCase()}`}>{roles.find((role) => role.code === member.role)?.label ?? member.role}</span></td><td><span className={`user-state ${member.approvalStatus === "PENDING" ? "is-pending" : member.active ? "is-active" : "is-inactive"}`}><i/>{member.approvalStatus === "PENDING" ? "Menunggu persetujuan" : member.active ? "Aktif" : "Nonaktif"}</span></td><td>{member.createdAt ? new Date(member.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—"}</td></tr>)}</tbody></table></div> : <p className="table-empty">Tidak ada pengguna yang sesuai dengan filter.</p>}
        <div className="user-table-foot"><span>Akun nonaktif tidak dapat login ke workspace.</span><span>{filteredMembers.length} pengguna</span></div>
      </section>

      <aside className="user-detail-panel panel">
        {!selected ? <div className="user-detail-empty"><UserRound size={24}/><strong>Pilih pengguna</strong><span>Detail akun dan akses role tampil di sini.</span></div> : <>
          <div className="user-detail-head"><div><small>PROFIL PENGGUNA</small><h2>Detail akun</h2></div><span className={`user-state ${selected.approvalStatus === "PENDING" ? "is-pending" : selected.active ? "is-active" : "is-inactive"}`}><i/>{selected.approvalStatus === "PENDING" ? "Menunggu persetujuan" : selected.active ? "Aktif" : "Nonaktif"}</span></div>
          <div className="user-identity"><span className="user-large-avatar">{selected.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div><strong>{selected.name}</strong><small>{selectedRole?.label ?? selected.role}</small></div></div>
          {canManage && (profileDraft?.memberId === selected.id
            ? <form className="stock-adjust-form" onSubmit={saveProfile}>
                <label>Nama profil<input required minLength={2} maxLength={120} value={profileDraft.name} onChange={(event) => setProfileDraft({ memberId: selected.id, name: event.target.value })}/></label>
                <button className="button-primary" disabled={saving}>{saving ? "Menyimpan..." : "Simpan profil"}</button>
                <button type="button" className="button-secondary" disabled={saving} onClick={() => setProfileDraft(null)}>Batal</button>
              </form>
            : <button type="button" className="button-secondary" onClick={() => { setError(""); setProfileDraft({ memberId: selected.id, name: selected.name }); }}>Edit profil</button>)}
          <dl className="user-detail-fields"><div><dt>Email login</dt><dd>{selected.email}</dd></div><div><dt>Workspace</dt><dd>Workspace aktif</dd></div><div><dt>Akun dibuat</dt><dd>{selected.createdAt ? new Date(selected.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "—"}</dd></div></dl>
          <div className="user-access-heading"><div><strong>Akses berdasarkan peran</strong><small>{selectedRole?.description ?? "Role standar workspace"}</small></div><ShieldCheck size={16}/></div>
          <ul className="user-access-list">{(selectedRole?.actions ?? []).map((action) => <li key={action}><Check size={13}/><span>{action}</span></li>)}</ul>
          <p className="user-access-note">Kontrol akses per orang/custom role belum tersedia. Hak akses mengikuti role bawaan dan pemeriksaan API.</p>
          {canManage && selected.approvalStatus === "PENDING" && <div className="user-detail-actions"><button className="button-primary" onClick={() => void reviewAccess(selected, "APPROVED")} disabled={saving}>Setujui sebagai Viewer</button><button className="button-secondary" onClick={() => void reviewAccess(selected, "REJECTED")} disabled={saving}>Tolak permintaan</button></div>}
          {canManage && selected.approvalStatus !== "PENDING" && <div className="user-detail-actions"><label>Ubah role<select value={draftRole} onChange={(event) => setRoleDraft({ memberId: selected.id, role: event.target.value })} disabled={saving || selected.id === currentUser?.id}>{assignableRoles.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}</select></label><button className="button-primary" onClick={() => void saveRole()} disabled={saving || draftRole === selected.role || selected.id === currentUser?.id}>Simpan role</button><button className="button-secondary" onClick={() => void toggleActive(selected)} disabled={saving || selected.id === currentUser?.id}>{selected.active ? "Nonaktifkan akun" : "Aktifkan akun"}</button></div>}
        </>}
      </aside>
    </div> : <div className="user-role-grid">{roles.map((role) => <article className="user-role-card panel" key={role.code}><header><span><ShieldCheck size={16}/></span><div><h2>{role.label}</h2><small>{members.filter((member) => member.active && member.role === role.code).length} akun aktif</small></div></header><p>{role.description}</p><ul>{role.actions.map((action) => <li key={action}><Check size={13}/>{action}</li>)}</ul></article>)}</div>}

    {createOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setCreateOpen(false); }}><section className="help-modal stock-adjust-modal user-create-modal"><button className="icon-button modal-close" aria-label="Tutup" onClick={() => !saving && setCreateOpen(false)}><X size={18}/></button><div className="modal-icon"><UserRound size={20}/></div><p className="eyebrow">AKUN LOGIN WORKSPACE</p><h2>Buat akun pengguna</h2><p className="user-create-description">Akun langsung tersimpan. Pengguna masuk memakai workspace, email, dan kata sandi awal.</p><form className="stock-adjust-form" onSubmit={createMember}><label>Nama lengkap<input required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name"/></label><label>Email login<input type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email"/></label><label>Kata sandi awal<input type="password" required minLength={12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password"/><small>Minimal 12 karakter. Simpan dan sampaikan melalui kanal aman.</small></label><label>Peran akun<select value={newRole} onChange={(event) => setNewRole(event.target.value)}>{assignableRoles.filter((item) => item.code !== "OWNER").map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}</select></label>{error && <div className="inbox-error" role="status">{error}</div>}<button className="button-primary" disabled={saving}>{saving ? "Menyimpan..." : "Buat akun dan aktifkan login"}</button></form></section></div>}
  </section>;
}
