export type BarcodeBar = { x: number; y: number; height: number };

export function barcodeIllustrationBars(code: string): { width: number; bars: BarcodeBar[] } {
  const bits = [1, 0, 1, 1, 0, 1, 0];
  for (const character of code) {
    const binary = character.charCodeAt(0).toString(2).padStart(7, "0");
    for (const bit of binary) bits.push(bit === "1" ? 1 : 0, 0);
    bits.push(0, 0);
  }
  bits.push(1, 1, 0, 1, 0, 1, 1);
  const bars: BarcodeBar[] = [];
  bits.forEach((bit, index) => { if (bit) bars.push({ x: 8 + index * 2, y: index % 9 === 0 ? 1 : 5, height: index % 9 === 0 ? 38 : 30 }); });
  return { width: 8 + bits.length * 2 + 8, bars };
}
