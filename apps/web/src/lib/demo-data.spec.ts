import { describe, expect, it } from "vitest";
import { channels, metrics, orders, products } from "./demo-data";

describe("clearly labelled demo fixtures", () => {
  it("covers only the four channels in the product brief", () => {
    expect(channels.map(({ channel }) => channel)).toEqual(["shopee", "tokopedia", "tiktok_shop", "blibli"]);
  });

  it("calculates positive available inventory for every sample SKU", () => {
    expect(products.every(({ onHand, reserved, buffer }) => onHand - reserved - buffer >= 0)).toBe(true);
  });

  it("uses internally consistent count fixtures", () => {
    expect(orders.every(({ total, itemCount }) => total > 0 && itemCount > 0)).toBe(true);
    expect(metrics.paidOrders).toBeGreaterThan(0);
    expect(metrics.openConversations).toBe(0);
  });
});
