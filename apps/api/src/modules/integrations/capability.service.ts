import { Injectable } from "@nestjs/common";
import type { ChannelCapability } from "@ipteknesia/contracts" with { "resolution-mode": "import" };

@Injectable()
export class CapabilityService {
  list(): ChannelCapability[] {
    return [
      { channel: "shopee", displayName: "Shopee", connection: "mock_only", orders: "mock_only", inventory: "mock_only", chat: "mock_only", note: "Menunggu verifikasi akses Open Platform." },
      { channel: "tokopedia", displayName: "Tokopedia", connection: "unverified", orders: "unverified", inventory: "unverified", chat: "unverified", note: "Kapabilitas harus diverifikasi per akun/partner." },
      { channel: "tiktok_shop", displayName: "TikTok Shop", connection: "unverified", orders: "unverified", inventory: "unverified", chat: "unverified", note: "Jalur integrasi dan izin belum dikonfirmasi." },
      { channel: "blibli", displayName: "Blibli", connection: "unverified", orders: "unverified", inventory: "unverified", chat: "unverified", note: "Menunggu verifikasi dokumentasi dan akses." },
    ];
  }
}
