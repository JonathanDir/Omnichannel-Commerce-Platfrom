import { barcodeIllustrationBars } from "./barcode-illustration-data";

export function BarcodeIllustration({ code, className = "" }: { code: string; className?: string }) {
  const pattern = barcodeIllustrationBars(code);
  return <span className={className} aria-label="Ilustrasi visual kode demo, bukan barcode yang bisa dipindai"><svg role="img" aria-label="Ilustrasi barcode demo, tidak dapat dipindai" viewBox={"0 0 " + pattern.width + " 44"} preserveAspectRatio="none">{pattern.bars.map((bar, index) => <rect key={index} x={bar.x} y={bar.y} width="2" height={bar.height} fill="#172b45"/>)}</svg></span>;
}
