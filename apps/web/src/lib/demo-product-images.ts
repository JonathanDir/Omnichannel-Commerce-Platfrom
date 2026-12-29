import { products } from "@/lib/demo-data";

const demoProductImages: Record<string, string> = {
  "DEMO-CBL-002": "/brand/products/usb-c-cable.svg",
  "DEMO-CHG-065": "/brand/products/gan-charger.svg",
  "DEMO-CLN-005": "/brand/products/electronics-cleaning-kit.svg",
  "DEMO-FLS-128": "/brand/products/usb-flash-drive.svg",
  "DEMO-HDM-021": "/brand/products/usb-c-cable.svg",
  "DEMO-HDP-030": "/brand/products/tws-earbuds.svg",
  "DEMO-HUB-014": "/brand/products/usb-c-hub.svg",
  "DEMO-KBD-002": "/brand/products/wireless-keyboard.svg",
  "DEMO-KEY-075": "/brand/products/wireless-keyboard.svg",
  "DEMO-LGT-001": "/brand/products/monitor-lightbar.svg",
  "DEMO-MIC-020": "/brand/products/usb-microphone.svg",
  "DEMO-MSE-008": "/brand/products/wireless-mouse.svg",
  "DEMO-PAD-XL1": "/brand/products/gaming-mousepad.svg",
  "DEMO-PHN-011": "/brand/products/laptop-stand.svg",
  "DEMO-PWB-020": "/brand/products/power-bank.svg",
  "DEMO-RTR-W6": "/brand/products/wifi-router.svg",
  "DEMO-SPK-010": "/brand/products/bluetooth-speaker.svg",
  "DEMO-SSD-001": "/brand/products/portable-ssd.svg",
  "DEMO-STD-021": "/brand/products/laptop-stand.svg",
  "DEMO-WBC-108": "/brand/products/webcam.svg",
};
const fixtureImages = Object.fromEntries(products.map((product) => [product.sku, product.image]));

export function getProductImage(sku: string): string {
  const key = sku.trim().toUpperCase();
  return demoProductImages[key] ?? fixtureImages[key] ?? "/brand/products/product-generic.svg";
}
