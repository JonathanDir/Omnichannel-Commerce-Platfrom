"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import { Plus, Search, ShieldCheck, X } from "lucide-react";
import { products as demoProducts } from "@/lib/demo-data";
import { getProductImage } from "@/lib/demo-product-images";

type InventoryProduct = { id: string; sku: string; name: string; variant: string | null; category?: string; kind?: string; image?: string; onHand: number; reserved: number; buffer: number; available: number; listingCount: number };
type Movement = { id: string; type: string; quantity: number; reason: string; reference: string | null; createdAt: string; actor: { name: string }; product: { masterSku: string; name: string } };
type Reservation = { id: string; state: string; quantity: number; reference: string; createdAt: string; product: { masterSku: string; name: string }; pool: { name: string }; actor: { name: string } };
const apiBase = "";
export function InventoryApiPage({ notify }: { notify: (message: string) => void }) {
  const [items, setItems] = useState<InventoryProduct[]>(demoProducts.map((item, index) => ({ ...item, id: `demo-${index}`, available: item.onHand - item.reserved - item.buffer, listingCount: item.listings })));
  const [authenticated, setAuthenticated] = useState(false);
  const [canAdjust, setCanAdjust] = useState(false);
  const [canManageCatalog, setCanManageCatalog] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState<InventoryProduct | null>(null);
  const [bufferTarget, setBufferTarget] = useState<InventoryProduct | null>(null);
  const [bufferValue, setBufferValue] = useState("");
  const [bufferReason, setBufferReason] = useState("");
  const [historyTarget, setHistoryTarget] = useState<InventoryProduct | null>(null);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [inventoryTab, setInventoryTab] = useState<"Ringkasan stok" | "Pergerakan stok" | "Reservasi">("Ringkasan stok");
  const [activityLoading, setActivityLoading] = useState(false);
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newSku, setNewSku] = useState("");
  const [newName, setNewName] = useState("");
  const [newVariant, setNewVariant] = useState("");

  async function load() {
    const session = await fetch(`${apiBase}/api/v1/auth/me`, { credentials: "include", cache: "no-store" });
    if (!session.ok) { setAuthenticated(false); setLoading(false); return; }
    const sessionData = await session.json() as { user: { role: string } };
    setAuthenticated(true);
    setCanAdjust(["owner", "admin", "inventory_staff"].includes(sessionData.user.role));
    setCanManageCatalog(["owner", "admin", "manager"].includes(sessionData.user.role));
    const response = await fetch(`${apiBase}/api/v1/inventory/products`, { credentials: "include", cache: "no-store" });
    if (!response.ok) throw new Error("Saldo stok belum dapat dimuat.");
    const payload = await response.json() as { data: InventoryProduct[] };
    setItems(payload.data);
    setLoading(false);
  }

  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    try {
      const response = await fetch(`${apiBase}/api/v1/products`, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ masterSku: newSku, name: newName, variant: newVariant || undefined }) });
      if (!response.ok) throw new Error(response.status === 409 ? "Master SKU tersebut sudah ada." : "Produk belum dapat disimpan.");
      setCreateOpen(false); setNewSku(""); setNewName(""); setNewVariant(""); await load(); notify("Master SKU dan saldo awal nol berhasil dibuat.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Produk gagal disimpan."); }
  }

  // Initial network load hydrates this page's server-backed state.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load().catch((cause: unknown) => { setError(cause instanceof Error ? cause.message : "Gagal memuat data stok."); setLoading(false); }); }, []);
  const visible = items.filter((item) => `${item.sku} ${item.name} ${item.variant ?? ""}`.toLowerCase().includes(search.toLowerCase()));

  async function openInventoryTab(tab: "Ringkasan stok" | "Pergerakan stok" | "Reservasi") {
    setInventoryTab(tab);
    setError("");
    if (!authenticated || tab === "Ringkasan stok") return;
    setActivityLoading(true);
    try {
      const endpoint = tab === "Pergerakan stok" ? "movements" : "reservations";
      const response = await fetch(`${apiBase}/api/v1/inventory/${endpoint}`, { credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error("Data aktivitas inventaris belum dapat dimuat.");
      const result = await response.json() as { data: Movement[] | Reservation[] };
      if (tab === "Pergerakan stok") setMovements(result.data as Movement[]);
      else setReservations(result.data as Reservation[]);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Data inventaris belum dapat dimuat."); }
    finally { setActivityLoading(false); }
  }

  async function submitAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!target) return;
    const amount = Number(delta);
    if (!Number.isInteger(amount) || amount === 0) { setError("Masukkan perubahan stok dalam bilangan bulat selain nol."); return; }
    setSaving(true); setError("");
    try {
      const response = await fetch(`${apiBase}/api/v1/inventory/products/${encodeURIComponent(target.id)}/adjustments`, {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ delta: amount, reason }),
      });
      if (!response.ok) throw new Error(response.status === 403 ? "Hanya owner/admin yang dapat menyesuaikan stok saat ini." : "Penyesuaian ditolak. Periksa alasan dan stok tersedia.");
      await load(); setTarget(null); setDelta(""); setReason(""); notify("Penyesuaian stok tersimpan di ledger workspace; belum disinkronkan ke marketplace.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Penyesuaian stok gagal."); }
    finally { setSaving(false); }
  }

  async function submitBuffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!bufferTarget) return;
    const value = Number(bufferValue);
    if (!Number.isInteger(value) || value < 0) { setError("Buffer harus berupa angka nol atau lebih."); return; }
    setSaving(true); setError("");
    try {
      const response = await fetch(`${apiBase}/api/v1/inventory/products/${encodeURIComponent(bufferTarget.id)}/buffer`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ buffer: value, reason: bufferReason }) });
      if (!response.ok) throw new Error("Buffer tidak dapat diubah. Pastikan nilainya tidak membuat stok tersedia negatif.");
      setBufferTarget(null); await load(); notify("Safety buffer tersimpan di workspace.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Buffer gagal disimpan."); }
    finally { setSaving(false); }
  }

  async function showHistory(product: InventoryProduct) {
    setHistoryTarget(product); setMovements([]); setError("");
    if (!authenticated) { notify("Masuk ke workspace untuk melihat ledger yang tersimpan."); return; }
    try {
      const response = await fetch(`${apiBase}/api/v1/inventory/movements?productId=${encodeURIComponent(product.id)}`, { credentials: "include", cache: "no-store" });
      if (!response.ok) throw new Error("Riwayat stok belum dapat dimuat.");
      const result = await response.json() as { data: Movement[] }; setMovements(result.data);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Riwayat stok belum dapat dimuat."); }
  }

  return <>
    <div className="page-heading"><div><div className="eyebrow">KATALOG & STOK</div><h1>Inventory<span className="heading-period">.</span></h1><p>Satu gambaran saldo SKU dan listing di seluruh toko.</p></div>{canManageCatalog && <button className="button-primary" onClick={() => setCreateOpen(true)}><Plus size={15}/> Tambah Master SKU</button>}</div>
    {!authenticated && <div className="inbox-notice"><ShieldCheck size={16}/><span><strong>Pratinjau demo.</strong> Masuk ke workspace untuk membaca saldo tersimpan dan menyesuaikan stok.</span></div>}
    {error && <div className="inbox-error" role="status">{error}</div>}
    <div className="inventory-tabs" role="tablist" aria-label="Tampilan inventaris">
      {(["Ringkasan stok", "Pergerakan stok", "Reservasi"] as const).map((tab) => <button key={tab} role="tab" aria-selected={inventoryTab === tab} className={inventoryTab === tab ? "active" : ""} onClick={() => void openInventoryTab(tab)}>{tab}</button>)}
    </div>
    {inventoryTab === "Ringkasan stok" ? <>
    <div className="metric-strip"><div><span>Total Master SKU</span><strong>{items.length}</strong></div><div><span>Perlu perhatian</span><strong className="text-amber">{items.filter((item) => item.available <= 5).length}</strong></div><div><span>Listing terpetakan</span><strong>{items.reduce((sum, item) => sum + item.listingCount, 0)}</strong></div><div><span>Sumber data</span><strong className="small-value">{authenticated ? "Workspace" : "Demo"}</strong></div></div>
    <div className="panel standalone-panel"><div className="panel-header"><div><h2>Inventaris Master SKU</h2><p>Stok tersedia = on hand − reserved − buffer</p></div><label className="search-inline"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari SKU atau produk"/></label></div>
      {authenticated && items.some((item) => item.sku.startsWith("DEMO-")) && <div className="inventory-data-note"><ShieldCheck size={14}/><span>SKU berawalan <strong>DEMO-</strong> adalah produk contoh workspace dan tidak terhubung ke listing Shopee, Tokopedia, TikTok Shop, atau Blibli. Saldo inventarisnya tetap terlihat terpisah di sini.</span></div>}
      {!authenticated && <div className="inventory-data-note"><ShieldCheck size={14}/><span>Kategori dan jenis barang pada contoh demo hanya label tampilan. Model produk tersimpan saat ini hanya mendukung SKU, nama, dan varian.</span></div>}
      <div className="table-scroll"><table className="orders-table inventory-table"><thead><tr><th>MASTER SKU</th><th>PRODUK</th><th>KATEGORI / JENIS</th><th>ON HAND</th><th>RESERVED</th><th>BUFFER</th><th>TERSEDIA</th><th>LISTING</th><th>RIWAYAT</th>{canAdjust && <th>AKSI</th>}</tr></thead><tbody>{visible.map((product) => { const stockUnit = product.kind === "Digital" ? "kode" : "unit"; return <tr key={product.id}><td><strong>{product.sku}</strong>{product.sku.startsWith("DEMO-") && <span className="inventory-demo-badge">DATA DEMO</span>}</td><td><span className="product-name-cell"><span className="product-thumb"><Image src={product.image ?? getProductImage(product.sku)} alt="" width={52} height={40}/></span><span><strong>{product.name}</strong><small>{product.variant ?? "Varian utama"}</small></span></span></td><td><span className="inventory-classification"><strong>{product.category ?? "Belum diklasifikasikan"}</strong><small>{product.kind ?? (authenticated ? "Tidak ada di model data" : "Jenis demo")}</small></span></td><td>{product.onHand} {stockUnit}</td><td>{product.reserved} {stockUnit}</td><td>{product.buffer} {stockUnit}{canAdjust && <button className="buffer-edit" aria-label={`Ubah buffer ${product.sku}`} onClick={() => { setBufferTarget(product); setBufferValue(String(product.buffer)); setBufferReason(""); }}>Ubah</button>}</td><td><span className={`stock-available ${product.available <= 3 ? "stock-low" : ""}`}>{product.available} {stockUnit}</span></td><td>{product.listingCount} listing</td><td><button className="text-link" onClick={() => void showHistory(product)}>Lihat</button></td>{canAdjust && <td><button className="text-link" onClick={() => { setTarget(product); setDelta(""); setReason(""); }}>Sesuaikan</button></td>}</tr>; })}</tbody></table>{loading && <p className="table-empty">Memuat saldo…</p>}{!loading && visible.length === 0 && <p className="table-empty">Belum ada produk untuk ditampilkan.</p>}</div>
      <div className="inventory-foot"><span><ShieldCheck size={15}/> {authenticated ? "Saldo workspace berasal dari ledger internal." : "Angka pratinjau adalah data contoh."}</span><span>{authenticated ? "Penyesuaian belum dikirim ke marketplace." : ""}</span></div>
    </div>
    </> : inventoryTab === "Pergerakan stok" ? <section className="panel inventory-activity-panel"><div className="panel-header"><div><h2>Pergerakan stok</h2><p>Riwayat penyesuaian yang tercatat di ledger workspace.</p></div></div>
      {!authenticated ? <p className="table-empty">Masuk ke workspace untuk melihat riwayat tersimpan.</p> : activityLoading ? <p className="table-empty">Memuat pergerakan stok…</p> : <div className="table-scroll"><table className="orders-table"><thead><tr><th>WAKTU</th><th>PRODUK</th><th>JENIS</th><th>PERUBAHAN</th><th>ALASAN</th><th>PETUGAS</th></tr></thead><tbody>{movements.map((item) => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString("id-ID")}</td><td><strong>{item.product.masterSku}</strong><small className="inventory-cell-subtitle">{item.product.name}</small></td><td>{item.type === "ADJUSTMENT" ? "Penyesuaian" : item.type}</td><td><strong className={item.quantity < 0 ? "text-amber" : ""}>{item.quantity > 0 ? "+" : ""}{item.quantity}</strong></td><td>{item.reason}{item.reference ? ` · ${item.reference}` : ""}</td><td>{item.actor.name}</td></tr>)}</tbody></table>{movements.length === 0 && <p className="table-empty">Belum ada pergerakan yang tercatat.</p>}</div>}
    </section> : <section className="panel inventory-activity-panel"><div className="panel-header"><div><h2>Reservasi stok</h2><p>Jumlah unit yang dialokasikan sementara untuk referensi pesanan.</p></div></div>
      {!authenticated ? <p className="table-empty">Masuk ke workspace untuk melihat reservasi tersimpan.</p> : activityLoading ? <p className="table-empty">Memuat reservasi…</p> : <div className="table-scroll"><table className="orders-table"><thead><tr><th>WAKTU</th><th>REFERENSI</th><th>PRODUK</th><th>JUMLAH</th><th>POOL STOK</th><th>STATUS</th><th>DIBUAT OLEH</th></tr></thead><tbody>{reservations.map((item) => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString("id-ID")}</td><td><strong>{item.reference}</strong></td><td>{item.product.masterSku}<small className="inventory-cell-subtitle">{item.product.name}</small></td><td>{item.quantity}</td><td>{item.pool.name}</td><td><span className={`order-status ${item.state === "ACTIVE" ? "status-processing" : "status-paid"}`}>{item.state === "ACTIVE" ? "Aktif" : item.state === "FULFILLED" ? "Dipenuhi" : "Dilepas"}</span></td><td>{item.actor.name}</td></tr>)}</tbody></table>{reservations.length === 0 && <p className="table-empty">Belum ada reservasi stok.</p>}</div>}
    </section>}
    {target && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setTarget(null); }}><section className="help-modal stock-adjust-modal"><button className="icon-button modal-close" aria-label="Tutup" onClick={() => setTarget(null)}><X size={18}/></button><p className="eyebrow">LEDGER STOK</p><h2>Sesuaikan ketersediaan</h2><p>{target.sku} · {target.name}<br/>Saldo saat ini: {target.onHand} {target.kind === "Digital" ? "kode/lisensi" : "unit"}</p>{error && <div className="inbox-error">{error}</div>}<form className="stock-adjust-form" onSubmit={submitAdjustment}><label>Perubahan {target.kind === "Digital" ? "kode/lisensi" : "unit"}<input type="number" step="1" required value={delta} onChange={(event) => setDelta(event.target.value)} placeholder={target.kind === "Digital" ? "contoh: 5 atau -2 kode" : "contoh: 5 atau -2 unit"}/></label><label>Alasan<input required minLength={3} maxLength={240} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="contoh: Hasil verifikasi ketersediaan"/></label><button className="button-primary" disabled={saving}>{saving ? "Menyimpan…" : "Simpan penyesuaian"}</button></form></section></div>}
    {bufferTarget && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setBufferTarget(null); }}><section className="help-modal stock-adjust-modal"><button className="icon-button modal-close" aria-label="Tutup" onClick={() => setBufferTarget(null)}><X size={18}/></button><p className="eyebrow">BUFFER STOK</p><h2>Ubah buffer</h2><p>{bufferTarget.sku} · {bufferTarget.name}<br/>Ketersediaan saat ini: {bufferTarget.available} {bufferTarget.kind === "Digital" ? "kode" : "unit"}</p><form className="stock-adjust-form" onSubmit={submitBuffer}><label>Jumlah buffer ({bufferTarget.kind === "Digital" ? "kode" : "unit"})<input type="number" min="0" step="1" required value={bufferValue} onChange={(event) => setBufferValue(event.target.value)}/></label><label>Alasan<input required minLength={3} maxLength={240} value={bufferReason} onChange={(event) => setBufferReason(event.target.value)} placeholder="contoh: Atur jumlah minimum"/></label><button className="button-primary" disabled={saving}>{saving ? "Menyimpan…" : "Simpan buffer"}</button></form></section></div>}
    {historyTarget && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setHistoryTarget(null); }}><section className="help-modal stock-adjust-modal history-modal"><button className="icon-button modal-close" aria-label="Tutup" onClick={() => setHistoryTarget(null)}><X size={18}/></button><p className="eyebrow">RIWAYAT INVENTARIS</p><h2>{historyTarget.sku}</h2><p>{historyTarget.name} · ledger terbaru</p>{error && <div className="inbox-error">{error}</div>}<div className="movement-list">{movements.map((movement) => <article key={movement.id}><span className={`movement-quantity ${movement.quantity < 0 ? "movement-negative" : ""}`}>{movement.quantity > 0 ? "+" : ""}{movement.quantity}</span><div><strong>{movement.type}</strong><small>{movement.reason}{movement.reference ? ` · ${movement.reference}` : ""}</small><small>{movement.actor.name} · {new Date(movement.createdAt).toLocaleString("id-ID")}</small></div></article>)}{authenticated && movements.length === 0 && !error && <p className="table-empty">Belum ada pergerakan stok.</p>}</div></section></div>}
    {createOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false); }}><section className="help-modal stock-adjust-modal"><button className="icon-button modal-close" aria-label="Tutup" onClick={() => setCreateOpen(false)}><X size={18}/></button><p className="eyebrow">KATALOG PRODUK</p><h2>Tambah Master SKU</h2><p>Produk baru dimulai dengan saldo nol. Masukkan stok awal lewat penyesuaian ledger setelah produk dibuat.</p><div className="inventory-data-note"><ShieldCheck size={14}/><span>Form tersimpan hanya menerima SKU, nama, dan varian. Kategori/jenis digital belum tersedia di API.</span></div>{error && <div className="inbox-error">{error}</div>}<form className="stock-adjust-form" onSubmit={submitProduct}><label>Master SKU<input required minLength={2} maxLength={64} pattern="[A-Za-z0-9._-]+" value={newSku} onChange={(event) => setNewSku(event.target.value.toLocaleUpperCase("en-US"))} placeholder="contoh: IPT-CHG-065"/></label><label>Nama produk<input required minLength={2} maxLength={160} value={newName} onChange={(event) => setNewName(event.target.value)} placeholder="contoh: Charger GaN USB-C 65 W"/></label><label>Varian (opsional)<input maxLength={120} value={newVariant} onChange={(event) => setNewVariant(event.target.value)} placeholder="contoh: Putih · 3 port"/></label><button className="button-primary">Buat Master SKU</button></form></section></div>}
  </>;
}
