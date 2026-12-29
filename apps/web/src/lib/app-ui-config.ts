import {
  Activity, Bell, Boxes, Headset, History, LayoutDashboard, Link2,
  MessageSquareText, ScanBarcode, Settings2, ShoppingBag, Truck, Users,
  UserRound, type LucideIcon,
} from "lucide-react";
import { channels } from "@/lib/demo-data";

/** Stable client-side page IDs. Labels and navigation metadata live here. */
export type Page =
  | "Dashboard" | "Pesanan" | "Produk & SKU" | "Inventory"
  | "Barcode & Label" | "Warehouse Scan" | "Stock Opname" | "Picking & Packing"
  | "Unified Inbox" | "CS Analytics" | "Marketplace & Toko" | "Sync Center"
  | "Laporan & Notifikasi" | "Audit Log" | "Pengaturan" | "Manajemen User" | "Profil";

export const APP_METADATA = {
  defaultWorkspaceCode: "ipteknesia",
  copyrightYear: 2027,
  legalName: "PT IPTEKNESIA Kreasi Digital",
} as const;

export const COPYRIGHT_TEXT = `© ${APP_METADATA.copyrightYear} ${APP_METADATA.legalName}. All rights reserved.`;

type PageMetadata = { label: string; group?: string; icon?: LucideIcon; inSidebar?: boolean; mode: "workspace" | "demo" | "preview" };
export const PAGE_CONFIG: Record<Page, PageMetadata> = {
  Dashboard: { label: "Dashboard", group: "OVERVIEW", icon: LayoutDashboard, mode: "demo" },
  Pesanan: { label: "Pesanan", group: "COMMERCE", icon: ShoppingBag, mode: "workspace" },
  "Produk & SKU": { label: "Produk & SKU", group: "COMMERCE", icon: Boxes, mode: "preview" },
  Inventory: { label: "Inventory", group: "COMMERCE", icon: Boxes, mode: "workspace" },
  "Barcode & Label": { label: "Barcode & Label", group: "WAREHOUSE MANAGEMENT", icon: ScanBarcode, mode: "preview" },
  "Warehouse Scan": { label: "Pemindaian Gudang", group: "WAREHOUSE MANAGEMENT", icon: ScanBarcode, mode: "workspace" },
  "Stock Opname": { label: "Stok Opname", group: "WAREHOUSE MANAGEMENT", icon: Boxes, mode: "preview" },
  "Picking & Packing": { label: "Pengambilan & Pengemasan", group: "WAREHOUSE MANAGEMENT", icon: Truck, mode: "preview" },
  "Unified Inbox": { label: "Kotak Masuk Terpadu", group: "CUSTOMER SERVICE", icon: MessageSquareText, mode: "workspace" },
  "CS Analytics": { label: "Analitik Layanan Pelanggan", group: "CUSTOMER SERVICE", icon: Headset, mode: "workspace" },
  "Marketplace & Toko": { label: "Marketplace & Toko", group: "INTEGRASI & MONITORING", icon: Link2, mode: "preview" },
  "Sync Center": { label: "Sync Center", group: "INTEGRASI & MONITORING", icon: Activity, mode: "preview" },
  "Laporan & Notifikasi": { label: "Laporan & Notifikasi", group: "INTEGRASI & MONITORING", icon: Bell, mode: "workspace" },
  "Audit Log": { label: "Audit Log", group: "ADMINISTRATION", icon: History, mode: "workspace" },
  Pengaturan: { label: "Pengaturan", group: "ADMINISTRATION", icon: Settings2, mode: "workspace" },
  "Manajemen User": { label: "Manajemen User", group: "ADMINISTRATION", icon: Users, mode: "workspace" },
  Profil: { label: "Profil", inSidebar: false, icon: UserRound, mode: "workspace" },
};

export const PAGE_LABELS = Object.fromEntries(Object.entries(PAGE_CONFIG).map(([page, metadata]) => [page, metadata.label])) as Record<Page, string>;
export const NAV_GROUP_ORDER = ["OVERVIEW", "COMMERCE", "WAREHOUSE MANAGEMENT", "CUSTOMER SERVICE", "INTEGRASI & MONITORING", "ADMINISTRATION"] as const;
export const ROLE_PAGE_ACCESS: Record<string, Page[]> = {
  owner: ["Dashboard", "Pesanan", "Produk & SKU", "Inventory", "Barcode & Label", "Warehouse Scan", "Stock Opname", "Picking & Packing", "Unified Inbox", "CS Analytics", "Marketplace & Toko", "Sync Center", "Laporan & Notifikasi", "Audit Log", "Pengaturan", "Manajemen User", "Profil"],
  admin: ["Dashboard", "Pesanan", "Produk & SKU", "Inventory", "Barcode & Label", "Warehouse Scan", "Stock Opname", "Picking & Packing", "Unified Inbox", "CS Analytics", "Marketplace & Toko", "Sync Center", "Laporan & Notifikasi", "Audit Log", "Pengaturan", "Manajemen User", "Profil"],
  manager: ["Dashboard", "Pesanan", "Produk & SKU", "Inventory", "Unified Inbox", "Sync Center", "Laporan & Notifikasi", "Audit Log", "Profil"],
  inventory_staff: ["Produk & SKU", "Inventory", "Warehouse Scan", "Profil"],
  cs_supervisor: ["Unified Inbox", "CS Analytics", "Profil"],
  agent: ["Unified Inbox", "Profil"],
  analyst: ["Laporan & Notifikasi", "Audit Log", "Profil"],
  viewer: ["Laporan & Notifikasi", "Audit Log", "Profil"],
};
export const LANDING_PAGE_BY_ROLE: Record<string, Page> = {
  owner: "Dashboard", admin: "Dashboard", manager: "Dashboard",
  inventory_staff: "Inventory", cs_supervisor: "Unified Inbox", agent: "Unified Inbox",
  analyst: "Laporan & Notifikasi", viewer: "Laporan & Notifikasi",
};
export const ROLE_LABELS: Record<string, string> = {
  owner: "Owner", admin: "Administrator", manager: "Manajer commerce",
  inventory_staff: "Staf Inventaris", cs_supervisor: "Supervisor CS", agent: "Agen CS",
  analyst: "Analis", viewer: "Viewer",
};

export function getVisibleNavigation(role: string) {
  const allowed = ROLE_PAGE_ACCESS[role] ?? ["Profil"];
  return NAV_GROUP_ORDER.map((title) => ({
    title,
    items: (Object.entries(PAGE_CONFIG) as [Page, PageMetadata][])
      .filter(([page, metadata]) => metadata.group === title && metadata.inSidebar !== false && allowed.includes(page))
      .map(([page, metadata]) => ({ page, label: metadata.label, icon: metadata.icon!, mode: metadata.mode })),
  })).filter((group) => group.items.length > 0);
}

export const SETTINGS_TABS = [
  { id: "general", label: "Umum", kind: "local" },
  { id: "users", label: "Pengguna & Peran", kind: "route", page: "Manajemen User" },
  { id: "integrations", label: "Integrasi", kind: "route", page: "Marketplace & Toko" },
  { id: "notifications", label: "Notifikasi", kind: "route", page: "Laporan & Notifikasi", reportTab: "Notifikasi" },
  { id: "operations", label: "Aturan Operasional", kind: "local" },
  { id: "security", label: "Keamanan", kind: "local" },
  { id: "other", label: "Lainnya", kind: "local" },
] as const;

export const INTEGRATION_SUMMARY = (() => {
  const connected = channels.filter((channel) => channel.connection === "connected").length;
  const mock = channels.filter((channel) => channel.connection === "mock_only").length;
  return {
    connected,
    total: channels.length,
    liveEnabled: connected > 0,
    label: connected > 0 ? `${connected} dari ${channels.length} kanal terhubung` : "Belum ada koneksi marketplace live",
    detail: mock > 0 ? `${mock} kanal memiliki data simulasi; kanal lain belum diverifikasi.` : "Status kanal mengikuti hasil verifikasi koneksi.",
  };
})();
