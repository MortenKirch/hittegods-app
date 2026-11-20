/** "#2B5F82" → [43, 95, 130] */
function toRgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** [43, 95, 130] → "#2B5F82" */
function toHex([r, g, b]: number[]) {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}

/** A color `amount` of the way from `from` to `to` (0 = from, 1 = to). */
export function mix(from: string, to: string, amount: number) {
  const a = toRgb(from);
  const b = toRgb(to);
  return toHex(a.map((c, i) => c + (b[i] - c) * amount));
}

/** The color, mixed with black. darken("#2B5F82", 0.3) is 30% darker. */
export const darken = (hex: string, amount: number) => mix(hex, "#000000", amount);

/** The color, mixed with white. */
export const lighten = (hex: string, amount: number) => mix(hex, "#FFFFFF", amount);

/**
 * White or dark text, whichever is easier to read on `background`.
 * Uses how light the color looks to the eye (green looks lighter than blue).
 */
export function textColorOn(background: string) {
  const [r, g, b] = toRgb(background);
  const lightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lightness > 0.62 ? "#2A1A12" : "#FFFFFF";
}
