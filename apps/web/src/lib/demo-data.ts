import type { ChannelCapability, ChannelId, DashboardMetrics, OrderSummary } from "@ipteknesia/contracts";

export const channels: ChannelCapability[] = [
  { channel: "shopee", displayName: "Shopee", connection: "mock_only", orders: "mock_only", inventory: "mock_only", chat: "mock_only", note: "Menunggu verifikasi akses Open Platform." },
  { channel: "tokopedia", displayName: "Tokopedia", connection: "unverified", orders: "unverified", inventory: "unverified", chat: "unverified", note: "Kapabilitas harus diverifikasi per akun/partner." },
  { channel: "tiktok_shop", displayName: "TikTok Shop", connection: "unverified", orders: "unverified", inventory: "unverified", chat: "unverified", note: "Jalur integrasi dan izin belum dikonfirmasi." },
  { channel: "blibli", displayName: "Blibli", connection: "unverified", orders: "unverified", inventory: "unverified", chat: "unverified", note: "Menunggu verifikasi dokumentasi dan akses." },
];

/** All rows below are fixtures. The fixed reference date keeps date filters deterministic. */
export const demoReferenceDate = "2026-12-14";

export const orders: OrderSummary[] = [
  { id: "IP-284190", channel: "shopee", customer: "Nadya Putri", placedAt: "2026-12-14T09:42:00+07:00", itemCount: 2, total: 428000, status: "processing" },
  { id: "IP-284188", channel: "tiktok_shop", customer: "Rizky Ramadhan", placedAt: "2026-12-14T09:31:00+07:00", itemCount: 1, total: 189000, status: "paid" },
  { id: "IP-284185", channel: "tokopedia", customer: "Dewi Anggraini", placedAt: "2026-12-13T14:14:00+07:00", itemCount: 3, total: 612500, status: "shipped" },
  { id: "IP-284179", channel: "blibli", customer: "Andi Saputra", placedAt: "2026-12-12T11:56:00+07:00", itemCount: 1, total: 275000, status: "paid" },
  { id: "IP-284173", channel: "shopee", customer: "Maya Lestari", placedAt: "2026-12-11T08:40:00+07:00", itemCount: 2, total: 358000, status: "processing" },
  { id: "IP-284166", channel: "tokopedia", customer: "Fajar Pratama", placedAt: "2026-12-10T16:05:00+07:00", itemCount: 2, total: 748000, status: "paid" },
  { id: "IP-284151", channel: "tiktok_shop", customer: "Salsa Amelia", placedAt: "2026-12-09T13:22:00+07:00", itemCount: 1, total: 159000, status: "cancelled" },
  { id: "IP-284130", channel: "shopee", customer: "Bima Arya", placedAt: "2026-12-08T10:10:00+07:00", itemCount: 2, total: 498000, status: "shipped" },
];

export const activeDemoOrders = orders.filter((order) => order.status !== "cancelled");
const demoGross = activeDemoOrders.reduce((sum, order) => sum + order.total, 0);

export const metrics: DashboardMetrics = {
  gmv: demoGross,
  paidOrders: orders.filter((order) => order.status === "paid").length,
  unitsSold: activeDemoOrders.reduce((sum, order) => sum + order.itemCount, 0),
  averageOrderValue: Math.round(demoGross / activeDemoOrders.length),
  pendingOrders: orders.filter((order) => order.status === "paid").length,
  openConversations: 0,
};

/** Category and kind are demo labels only; Product currently stores SKU, name and variant. */
export const products = [
  { sku: "IPT-KBL-002", name: "Kabel USB-C Braided 2 m", variant: "Hitam · 2 meter", category: "Aksesori", kind: "Elektronik", image: "/brand/products/usb-c-cable.svg", onHand: 84, reserved: 17, buffer: 10, listings: 4 },
  { sku: "IPT-HUB-014", name: "USB-C Hub 6-in-1", variant: "Space Gray", category: "Aksesori", kind: "Elektronik", image: "/brand/products/usb-c-hub.svg", onHand: 18, reserved: 8, buffer: 8, listings: 3 },
  { sku: "IPT-MSE-008", name: "Wireless Mouse Silent", variant: "Putih", category: "Periferal", kind: "Elektronik", image: "/brand/products/wireless-mouse.svg", onHand: 46, reserved: 9, buffer: 8, listings: 4 },
  { sku: "IPT-STD-021", name: "Laptop Stand Aluminium", variant: "Silver", category: "Aksesori", kind: "Elektronik", image: "/brand/products/laptop-stand.svg", onHand: 10, reserved: 3, buffer: 5, listings: 2 },
  { sku: "IPT-CHG-065", name: "Charger GaN USB-C 65 W", variant: "Putih · 3 port", category: "Pengisian daya", kind: "Elektronik", image: "/brand/products/gan-charger.svg", onHand: 32, reserved: 7, buffer: 8, listings: 3 },
  { sku: "IPT-AUD-032", name: "TWS Earbuds ANC", variant: "Graphite", category: "Audio", kind: "Elektronik", image: "/brand/products/tws-earbuds.svg", onHand: 21, reserved: 6, buffer: 5, listings: 4 },
  { sku: "IPT-PWB-020", name: "Power Bank 20.000 mAh", variant: "Navy · USB-C PD", category: "Pengisian daya", kind: "Elektronik", image: "/brand/products/power-bank.svg", onHand: 16, reserved: 4, buffer: 6, listings: 3 },
  { sku: "IPT-KBD-104", name: "Keyboard Wireless Compact", variant: "Layout US · Putih", category: "Periferal", kind: "Elektronik", image: "/brand/products/wireless-keyboard.svg", onHand: 14, reserved: 3, buffer: 5, listings: 2 },
  { sku: "IPT-WBC-108", name: "Webcam Full HD", variant: "1080p · Hitam", category: "Periferal", kind: "Elektronik", image: "/brand/products/webcam.svg", onHand: 9, reserved: 2, buffer: 5, listings: 2 },
  { sku: "IPT-DIG-100", name: "Voucher Belanja Digital Rp100.000", variant: "Kode elektronik · 1 kali pakai", category: "Voucher", kind: "Digital", image: "/brand/products/digital-voucher.svg", onHand: 40, reserved: 8, buffer: 10, listings: 2 },
  { sku: "IPT-DIG-SFT", name: "Lisensi Aplikasi Produktivitas 1 Tahun", variant: "Aktivasi digital · 1 perangkat", category: "Lisensi", kind: "Digital", image: "/brand/products/digital-license.svg", onHand: 25, reserved: 3, buffer: 5, listings: 1 },
];

export type { ChannelId };

/** Local-only aliases used to demonstrate lookup. They are not registered provider barcodes. */
export const demoBarcodeAliases: Record<string, string> = {
  "8997234560012": "IPT-KBL-002",
  "8997234560013": "IPT-HUB-014",
  "8997234560014": "IPT-MSE-008",
  "8997234560015": "IPT-STD-021",
};
