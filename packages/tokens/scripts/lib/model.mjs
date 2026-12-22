/**
 * Token model: validation, reference resolution and CSS value formatting shared by
 * every emitter.
 */
import { withAlpha } from '../../src/js/color.mjs';

const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TYPES = new Set(['color', 'dimension', 'fontFamily', 'fontWeight', 'number', 'duration', 'cubicBezier', 'shadow', 'typography', 'css']);

export const isRef = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && typeof v.ref === 'string';

/** Every token name referenced anywhere inside a value. */
export function refsIn(v, out = new Set()) {
  if (isRef(v)) out.add(v.ref);
  else if (Array.isArray(v)) v.forEach((x) => refsIn(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => refsIn(x, out));
  return out;
}

export const camel = (name) => name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

export function createModel(defs) {
  const byName = new Map();
  const problems = [];
  for (const def of defs) {
    const t = { ...def, themed: 'light' in def || 'dark' in def };
    const where = `token "${t.name}"`;
    if (!NAME_RE.test(t.name ?? '')) problems.push(`${where}: name must be kebab-case`);
    if (byName.has(t.name)) problems.push(`${where}: duplicate name`);
    if (!TYPES.has(t.type)) problems.push(`${where}: unknown type ${t.type}`);
    if (!Array.isArray(t.group) || !t.group.length) problems.push(`${where}: missing group`);
    if (t.themed) {
      if ('value' in t) problems.push(`${where}: has both value and light/dark`);
      if (t.light === undefined || t.dark === undefined) problems.push(`${where}: needs both light and dark`);
      if (t.type !== 'color') problems.push(`${where}: only colors may vary by theme`);
    } else if (t.value === undefined) {
      problems.push(`${where}: no value`);
    }
    if (camel(t.name) !== camel(t.name).replace(/[^A-Za-z0-9]/g, '')) problems.push(`${where}: not JS-safe`);
    byName.set(t.name, t);
  }
  for (const t of byName.values()) {
    for (const r of refsIn([t.value, t.light, t.dark])) {
      if (!byName.has(r)) problems.push(`token "${t.name}": references unknown token "${r}"`);
    }
  }
  if (problems.length) throw new Error(`Invalid tokens:\n  ${problems.join('\n  ')}`);

  const model = {
    tokens: [...byName.values()],
    byName,
    /** True when the token's value is built from other tokens. */
    hasRefs: (t) => refsIn([t.value, t.light, t.dark]).size > 0,
    /** True when the token, or one that it is built from, has a value for each theme. */
    followsTheme: (t) => !!t.themed || [...refsIn([t.value])].some((name) => model.followsTheme(byName.get(name))),
    /** Raw (possibly referencing) value for a theme. */
    raw: (t, theme) => (t.themed ? t[theme] : t.value),
    /** Fully resolved value for a theme: no refs left, alphas applied. */
    resolve(t, theme, stack = []) {
      if (stack.includes(t.name)) throw new Error(`Reference cycle: ${[...stack, t.name].join(' -> ')}`);
      return resolveValue(model.raw(t, theme), theme, [...stack, t.name]);
    },
  };

  function resolveValue(v, theme, stack) {
    if (isRef(v)) {
      const target = byName.get(v.ref);
      const res = model.resolve(target, theme, stack);
      if (v.alpha == null) return res;
      if (target.type !== 'color') throw new Error(`alpha on non-color reference ${v.ref}`);
      return withAlpha(res, v.alpha);
    }
    if (Array.isArray(v)) return v.map((x) => resolveValue(x, theme, stack));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolveValue(x, theme, stack)]));
    return v;
  }

  // Surface cycles at build time rather than on first use.
  for (const t of model.tokens) model.resolve(t, 'light');
  return model;
}

// --- CSS formatting ---------------------------------------------------------------

const UNQUOTED_FAMILIES = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif',
  'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji', 'fangsong', '-apple-system', 'BlinkMacSystemFont']);

const pct = (a) => `${+(a * 100).toFixed(2)}%`;

/**
 * Format a (possibly referencing) value as CSS. References become var() calls, so the
 * output stays live: overriding a primitive re-themes everything built from it.
 */
export function formatCss(type, v, prefix) {
  const fmt = (x, t = type) => formatCss(t, x, prefix);
  if (isRef(v)) {
    const call = `var(--${prefix}-${v.ref})`;
    return v.alpha == null ? call : `color-mix(in srgb, ${call} ${pct(v.alpha)}, transparent)`;
  }
  switch (type) {
    case 'fontFamily':
      return v.map((f) => (UNQUOTED_FAMILIES.has(f) ? f : `"${f}"`)).join(', ');
    case 'cubicBezier':
      return `cubic-bezier(${v.join(', ')})`;
    case 'shadow':
      return v
        .map((l) => [l.inset ? 'inset' : '', fmt(l.x, 'dimension'), fmt(l.y, 'dimension'), fmt(l.blur, 'dimension'),
          fmt(l.spread, 'dimension'), fmt(l.color, 'color')].filter(Boolean).join(' '))
        .join(', ');
    case 'typography':
      return `${fmt(v.fontWeight, 'fontWeight')} ${fmt(v.fontSize, 'dimension')}/${fmt(v.lineHeight, 'dimension')} ${fmt(v.fontFamily, 'fontFamily')}`;
    default:
      return String(v);
  }
}
