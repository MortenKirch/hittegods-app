function toRgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function toHex([r, g, b]: number[]) {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}

export function mix(from: string, to: string, amount: number) {
  const a = toRgb(from);
  const b = toRgb(to);
  return toHex(a.map((c, i) => c + (b[i] - c) * amount));
}

export const darken = (hex: string, amount: number) =>
  mix(hex, "#000000", amount);

export const lighten = (hex: string, amount: number) =>
  mix(hex, "#FFFFFF", amount);

export function textColorOn(background: string) {
  const [r, g, b] = toRgb(background);
  const lightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lightness > 0.62 ? "#2A1A12" : "#FFFFFF";
}
