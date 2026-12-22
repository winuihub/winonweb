/**
 * tokens.light.json / tokens.dark.json in the W3C Design Tokens (DTCG) format, one file
 * per theme, for design tools (Figma variables via Tokens Studio, Style Dictionary, ...).
 *
 * Pure references are emitted as DTCG aliases ("{color.text.text-fill-color-primary}");
 * references with an alpha change, and values with no DTCG type, are emitted resolved.
 */
import { parseHex } from '../../src/js/color.mjs';
import { isRef } from '../lib/model.mjs';

const round = (n) => Math.round(n * 10000) / 10000;

function colorValue(hex) {
  const { r, g, b, a } = parseHex(hex);
  const out = { colorSpace: 'srgb', components: [r, g, b].map((c) => round(c / 255)) };
  if (a !== 1) out.alpha = round(a);
  out.hex = `#${hex.replace('#', '').slice(0, 6).toLowerCase()}`;
  return out;
}

function unitValue(s) {
  const m = /^(-?[\d.]+)(px|rem|ms|s)$/.exec(String(s).trim());
  if (!m) throw new Error(`not a single unit value: ${s}`);
  return { value: Number(m[1]), unit: m[2] };
}

export function emitDtcg(model, { prefix, theme, source }) {
  const pathOf = (t) => [...t.group, t.name].join('.');
  const alias = (name) => `{${pathOf(model.byName.get(name))}}`;

  /** A value, aliased where it is a plain reference, else resolved for this theme. */
  function val(type, v) {
    if (isRef(v) && v.alpha == null) return alias(v.ref);
    if (isRef(v)) return val(type, resolveAlpha(v));
    switch (type) {
      case 'color': return colorValue(v);
      case 'dimension': return unitValue(v);
      case 'duration': return unitValue(v);
      case 'fontFamily': case 'fontWeight': case 'number': case 'cubicBezier': return v;
      default: return v;
    }
  }
  function resolveAlpha(v) {
    // Reuse the model's resolver by resolving a synthetic one-off token.
    return model.resolve({ name: '(alpha)', themed: false, value: v }, theme);
  }

  const root = {
    $description: `WinUI 3 design tokens, ${theme} theme. CSS custom property prefix: --${prefix}-. Source: ${source}.`,
  };
  for (const t of model.tokens) {
    const raw = model.raw(t, theme);
    let $type = t.type;
    let $value;
    if (t.type === 'css') {
      $type = undefined;
      $value = raw;
    } else if (t.type === 'shadow') {
      $value = raw.map((l) => ({
        color: val('color', l.color), offsetX: val('dimension', l.x), offsetY: val('dimension', l.y),
        blur: val('dimension', l.blur), spread: val('dimension', l.spread), inset: Boolean(l.inset),
      }));
      if ($value.length === 1) $value = $value[0];
    } else if (t.type === 'typography') {
      const r = model.resolve(t, theme);
      $value = {
        fontFamily: val('fontFamily', raw.fontFamily),
        fontSize: val('dimension', raw.fontSize),
        fontWeight: val('fontWeight', raw.fontWeight),
        lineHeight: round(unitValue(r.lineHeight).value / unitValue(r.fontSize).value),
        letterSpacing: { value: 0, unit: 'px' },
      };
    } else {
      $value = val(t.type, raw);
    }
    const node = {};
    if ($type) node.$type = $type;
    node.$value = $value;
    if (t.description) node.$description = t.description;
    node.$extensions = {
      'winonweb': { cssVar: `--${prefix}-${t.name}`, ...(t.winui ? { winui: t.winui } : {}) },
    };
    let parent = root;
    for (const g of t.group) parent = parent[g] ??= {};
    parent[t.name] = node;
  }
  return JSON.stringify(root, null, 2) + '\n';
}
