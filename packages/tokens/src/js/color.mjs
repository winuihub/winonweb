/**
 * Small, dependency-free color helpers shared by the token build and the runtime
 * accent helper. sRGB hex in, sRGB hex out; OKLCH for perceptual math.
 */

/** @typedef {{ r: number, g: number, b: number, a: number }} Rgba  r/g/b 0-255, a 0-1 */
/** @typedef {{ l: number, c: number, h: number }} Oklch */

const HEX_RE = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/** Parse CSS hex (#rgb, #rgba, #rrggbb, #rrggbbaa). */
export function parseHex(hex) {
  const m = HEX_RE.exec(String(hex).trim());
  if (!m) throw new Error(`Not a CSS hex color: ${hex}`);
  let h = m[1];
  if (h.length <= 4) h = [...h].map((ch) => ch + ch).join('');
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
}

const hex2 = (v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');

/** Format as lower-case CSS hex; alpha is omitted when opaque. */
export function toHex({ r, g, b, a = 1 }) {
  const alpha = Math.round(a * 255);
  return `#${hex2(r)}${hex2(g)}${hex2(b)}${alpha === 255 ? '' : hex2(alpha)}`;
}

/** WinUI '#AARRGGBB' (or '#RRGGBB') -> CSS '#rrggbb[aa]'. */
export function argbToHex(argb) {
  const h = String(argb).replace(/^#/, '');
  if (h.length === 6) return toHex(parseHex(h));
  if (!/^[0-9a-f]{8}$/i.test(h)) throw new Error(`Not a WinUI ARGB color: ${argb}`);
  return toHex(parseHex(h.slice(2) + h.slice(0, 2)));
}

/** Multiply a color's alpha (what a XAML brush Opacity does). */
export function withAlpha(hex, factor) {
  const c = parseHex(hex);
  return toHex({ ...c, a: Math.round(c.a * factor * 255) / 255 });
}

/** Source-over composite of `top` onto an opaque `bottom`. */
export function composite(top, bottom) {
  const t = parseHex(top);
  const b = parseHex(bottom);
  const mix = (x, y) => x * t.a + y * (1 - t.a);
  return toHex({ r: mix(t.r, b.r), g: mix(t.g, b.g), b: mix(t.b, b.b), a: 1 });
}

// --- OKLab / OKLCH (Bjorn Ottosson) -------------------------------------------------

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** @returns {Oklch} l 0-1, c >= 0, h degrees 0-360 */
export function hexToOklch(hex) {
  const { r, g, b } = parseHex(hex);
  const [lr, lg, lb] = [r, g, b].map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const h = (Math.atan2(B, A) * 180) / Math.PI;
  return { l: L, c: Math.hypot(A, B), h: h < 0 ? h + 360 : h };
}

/** OKLCH -> linear-free sRGB channels 0-1 (may be out of gamut). */
function oklchToSrgb({ l: L, c, h }) {
  const rad = (h * Math.PI) / 180;
  const A = c * Math.cos(rad);
  const B = c * Math.sin(rad);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(fromLinear);
}

const inGamut = (rgb, eps = 1e-4) => rgb.every((v) => v >= -eps && v <= 1 + eps);

/** OKLCH -> sRGB hex, reducing chroma (keeping lightness and hue) until it fits sRGB. */
export function oklchToHex(lch) {
  let rgb = oklchToSrgb(lch);
  if (!inGamut(rgb)) {
    let lo = 0;
    let hi = lch.c;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToSrgb({ ...lch, c: mid }))) lo = mid;
      else hi = mid;
    }
    rgb = oklchToSrgb({ ...lch, c: lo });
  }
  const [r, g, b] = rgb.map((v) => Math.min(1, Math.max(0, v)) * 255);
  return toHex({ r, g, b, a: 1 });
}
