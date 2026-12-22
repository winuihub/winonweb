/**
 * Accent color helpers.
 *
 * Windows derives a 7-step palette (Light3..Dark3) from the user's accent color and
 * WinUI reads every accent brush from it. Web pages cannot read that palette, so the
 * tokens ship the Windows 11 default and these helpers build one from any color.
 *
 * The algorithm is not Windows' own (that is not public). It is calibrated so that the
 * Windows default blue reproduces the real Windows default palette, then applies the
 * same perceptual (OKLCH) steps to other colors.
 */
import { hexToOklch, oklchToHex, parseHex, toHex } from './color.mjs';

/** Windows 11 default accent palette (HKCU\...\Explorer\Accent\AccentPalette). */
export const DEFAULT_ACCENT = Object.freeze({
  light3: '#99ebff',
  light2: '#4cc2ff',
  light1: '#0091f8',
  base: '#0078d4',
  dark1: '#0067c0',
  dark2: '#003e92',
  dark3: '#001a68',
});

const STEPS = ['light3', 'light2', 'light1', 'dark1', 'dark2', 'dark3'];

const wrapHue = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

const CALIBRATION_HUE = hexToOklch(DEFAULT_ACCENT.base).h;

/** Per-step lightness, chroma and hue relationships measured from the Windows default. */
const CALIBRATION = (() => {
  const b = hexToOklch(DEFAULT_ACCENT.base);
  return STEPS.map((step) => {
    const c = hexToOklch(DEFAULT_ACCENT[step]);
    const light = step.startsWith('light');
    return {
      step,
      light,
      // Light steps: share of the remaining distance to white. Dark steps: ratio to base.
      t: light ? (c.l - b.l) / (1 - b.l) : c.l / b.l,
      chroma: c.c / b.c,
      hue: wrapHue(c.h - b.h),
    };
  });
})();

/**
 * Build a Windows-style 7-step accent palette from one color.
 * @param {string} base CSS hex color
 * @returns {{ light3: string, light2: string, light1: string, base: string, dark1: string, dark2: string, dark3: string }}
 */
export function accentPalette(base) {
  const baseHex = toHex({ ...parseHex(base), a: 1 });
  const b = hexToOklch(baseHex);
  // The default palette drifts in hue (blue -> cyan when lighter). That drift is a
  // property of blues, so apply it fully near the calibration hue and not at all for
  // hues more than 90 degrees away (reds, greens), where it would muddy the steps.
  const hueWeight = Math.max(0, Math.cos((wrapHue(b.h - CALIBRATION_HUE) * Math.PI) / 180));
  const out = { base: baseHex };
  for (const { step, light, t, chroma, hue } of CALIBRATION) {
    const l = light ? b.l + (1 - b.l) * t : b.l * t;
    out[step] = oklchToHex({ l: Math.min(1, Math.max(0, l)), c: b.c * chroma, h: b.h + hue * hueWeight });
  }
  return {
    light3: out.light3, light2: out.light2, light1: out.light1, base: out.base,
    dark1: out.dark1, dark2: out.dark2, dark3: out.dark3,
  };
}

const PROPS = {
  light3: 'accent-light-3', light2: 'accent-light-2', light1: 'accent-light-1', base: 'accent-base',
  dark1: 'accent-dark-1', dark2: 'accent-dark-2', dark3: 'accent-dark-3',
};

/**
 * Apply an accent to the page or to one subtree.
 *
 * Sets the seven `--<prefix>-accent-*` properties on `target`. When `target` is not the
 * root element it also sets `data-<prefix>-scope`, which makes the accent-derived tokens
 * (AccentFillColorDefault and friends) re-derive from the new palette inside it.
 *
 * @param {string | Partial<ReturnType<typeof accentPalette>>} accent hex color or full palette
 * @param {{ target?: HTMLElement, prefix?: string }} [options]
 */
export function applyAccent(accent, { target = document.documentElement, prefix = 'win' } = {}) {
  const palette = typeof accent === 'string' ? accentPalette(accent) : accent;
  for (const [step, prop] of Object.entries(PROPS)) {
    if (palette[step]) target.style.setProperty(`--${prefix}-${prop}`, palette[step]);
  }
  if (target !== target.ownerDocument.documentElement) target.setAttribute(`data-${prefix}-scope`, '');
  return palette;
}

/** Remove an accent set by applyAccent, returning `target` to the inherited one. */
export function clearAccent({ target = document.documentElement, prefix = 'win' } = {}) {
  for (const prop of Object.values(PROPS)) target.style.removeProperty(`--${prefix}-${prop}`);
  if (target !== target.ownerDocument.documentElement) target.removeAttribute(`data-${prefix}-scope`);
}

/**
 * The OS accent color via the CSS `AccentColor` system color, or null where the browser
 * does not expose it (Chromium hides it for privacy; Firefox and Safari expose it).
 */
export function systemAccentColor() {
  if (typeof CSS === 'undefined' || !CSS.supports('color', 'AccentColor')) return null;
  const probe = document.createElement('span');
  probe.style.cssText = 'color: AccentColor; display: none';
  document.body.append(probe);
  const rgb = getComputedStyle(probe).color;
  probe.remove();
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(rgb);
  return m ? toHex({ r: +m[1], g: +m[2], b: +m[3], a: 1 }) : null;
}
