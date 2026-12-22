/**
 * Token definition helpers.
 *
 * A token is a plain object:
 *   name         kebab-case, without prefix          'text-fill-color-primary'
 *   group        path used for docs and DTCG nesting ['color', 'text']
 *   type         DTCG type: color | dimension | fontFamily | fontWeight | number |
 *                duration | cubicBezier | shadow | typography, or 'css' for a raw CSS
 *                value with no DTCG equivalent (4-side paddings, filter lists)
 *   value        theme-independent value, or
 *   light, dark  per-theme values (colors only)
 *   hc           CSS system color used under `forced-colors: active`
 *   reducedMotion value used under `prefers-reduced-motion: reduce`
 *   winui        the WinUI resource key this token mirrors (provenance)
 *   description  one line for docs
 *
 * Values may reference other tokens with ref('name'), optionally with an alpha
 * multiplier: ref('accent-dark-1', 0.9) is the XAML `Opacity="0.9"` equivalent.
 */
import { metrics } from '../winui/snapshot.mjs';

/** Reference another token by name, optionally scaling its alpha. */
export const ref = (name, alpha) => (alpha == null ? { ref: name } : { ref: name, alpha });

/** 'TextOnAccentAAFillColorPrimary' -> 'text-on-accent-aa-fill-color-primary' */
export const kebab = (s) =>
  s
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase();

/** WinUI system color keys -> CSS system colors (CSS Color 4). */
export const SYSTEM_COLORS = {
  SystemColorWindowColor: 'Canvas',
  SystemColorWindowTextColor: 'CanvasText',
  SystemColorButtonFaceColor: 'ButtonFace',
  SystemColorButtonTextColor: 'ButtonText',
  SystemColorHighlightColor: 'Highlight',
  SystemColorHighlightTextColor: 'HighlightText',
  SystemColorHotlightColor: 'LinkText',
  SystemColorGrayTextColor: 'GrayText',
  Transparent: 'transparent',
};

/** Read a WinUI metric from the snapshot, failing loudly if it is missing. */
export function metric(key) {
  const m = metrics[key];
  if (!m) throw new Error(`WinUI metric ${key} is not in the snapshot; add it to scripts/sync-winui.mjs`);
  return m.value;
}

/** WinUI double -> CSS px. */
export const px = (key) => `${Number(metric(key))}px`;

/** WinUI Thickness 'L,T,R,B' (or 'N') -> CSS 'T R B L'. */
export function thickness(key, { bottomAdjust = 0 } = {}) {
  const parts = metric(key).split(',').map(Number);
  const [l, t, r, b] = parts.length === 1 ? [parts[0], parts[0], parts[0], parts[0]] : parts;
  const v = [t, r, b + bottomAdjust, l].map((n) => `${n}px`);
  if (v[0] === v[2] && v[1] === v[3]) return v[0] === v[1] ? v[0] : `${v[0]} ${v[1]}`;
  return v.join(' ');
}

/** WinUI 'hh:mm:ss.fff' -> CSS ms. */
export function duration(key) {
  const [h, m, s] = metric(key).split(':').map(Number);
  return `${Math.round(((h * 60 + m) * 60 + s) * 1000)}ms`;
}
