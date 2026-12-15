export type ChannelId = "shopee" | "tokopedia" | "tiktok_shop" | "blibli";
export type CapabilityState = "mock_only" | "unverified" | "connected" | "attention" | "disconnected";
export type ConversationStatus = "open" | "pending" | "resolved";
export type UserRole = "owner" | "admin" | "manager" | "inventory_staff" | "cs_supervisor" | "agent" | "analyst" | "viewer";

export interface ChannelCapability {
  channel: ChannelId;
  displayName: string;
  connection: CapabilityState;
  orders: CapabilityState;
  inventory: CapabilityState;
  chat: CapabilityState;
  note: string;
}

export interface DashboardMetrics {
  gmv: number;
  paidOrders: number;
  unitsSold: number;
  averageOrderValue: number;
  pendingOrders: number;
  openConversations: number;
}

export interface OrderSummary {
  id: string;
  channel: ChannelId;
  customer: string;
  placedAt: string;
  itemCount: number;
  total: number;
  status: "paid" | "processing" | "shipped" | "cancelled";
}
