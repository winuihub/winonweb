/**
 * tokens.css
 *
 * Modern path: every themed color is `light-dark(<light>, <dark>)`, so a subtree follows
 * whatever `color-scheme` it is in, and `data-<p>-theme` sets that. The tokens that depend on
 * the theme are re-declared on `[data-<p>-theme]` all the same: the builds of many apps (Vite,
 * Next, Nuxt) rewrite `light-dark()` for older browsers into variables, which are settled where
 * a token is declared and not where it is used. Tokens built from other tokens are re-declared
 * on `[data-<p>-scope]`, so overriding a primitive (say the accent palette) on an element
 * re-derives everything built from it there.
 *
 * Legacy path (no light-dark(): Safari < 17.5, Chrome < 123, Firefox < 120): themed
 * tokens are declared per theme with selectors instead.
 *
 * Forced colors: tokens map to CSS system colors, the web's HighContrast theme.
 */
import { formatCss } from '../lib/model.mjs';

export function emitCss(model, { prefix, banner }) {
  const v = (t, value) => formatCss(t.type, value, prefix);
  const decl = (t, value) => `--${prefix}-${t.name}: ${value};`;

  const modern = (t) => {
    if (!t.themed) return decl(t, v(t, t.value));
    const l = v(t, t.light);
    const d = v(t, t.dark);
    return decl(t, l === d ? l : `light-dark(${l}, ${d})`);
  };

  /** Declarations grouped under `/* group *\/` comments, indented for a rule body. */
  function block(tokens, toDecl, indent) {
    const out = [];
    let group = null;
    for (const t of tokens) {
      const g = t.group.join(' / ');
      if (g !== group) {
        if (group !== null) out.push('');
        out.push(`/* ${g} */`);
        group = g;
      }
      out.push(toDecl(t));
    }
    return out.map((line) => (line ? indent + line : line)).join('\n');
  }

  const rule = (selector, tokens, toDecl, indent = '  ') =>
    tokens.length ? `${indent}${selector} {\n${block(tokens, toDecl, indent + '  ')}\n${indent}}` : '';

  const all = model.tokens;
  const literal = all.filter((t) => !model.hasRefs(t));
  const derived = all.filter((t) => model.hasRefs(t));
  const themed = all.filter((t) => t.themed);
  const follows = (t) => model.followsTheme(t);
  const constant = (t) => !model.followsTheme(t);
  const motion = all.filter((t) => t.reducedMotion !== undefined);
  const hc = all.filter((t) => t.hc !== undefined);
  const theme = (name) => `[data-${prefix}-theme="${name}"]`;
  const anyTheme = `[data-${prefix}-theme]`;
  const scope = `[data-${prefix}-scope]`;
  const L = `${prefix}.tokens`;

  const perTheme = (which) => (t) => decl(t, v(t, t[which]));

  // Font-family aliases with a fixed optical size (see tokens/typography.mjs). They must
  // be document-level: @font-face inside a shadow root is ignored.
  const faces = all
    .filter((t) => t.face)
    .map(({ face: f }) => f.file ? `@font-face {
  font-family: "${f.family}";
  src: url("./${f.file}") format("woff2");
}` : `@font-face {
  font-family: "${f.family}";
  src: local("${f.local}");
  font-weight: 100 900;
  font-variation-settings: "opsz" ${f.opsz};
}`)
    .join('\n');

  return `${banner}
${faces}

@layer ${L} {
  :root {
    color-scheme: light dark;
  }
${rule(':root', literal.filter(constant), modern)}

  /* A value for each theme. */
${rule(`:root,\n  ${anyTheme}`, literal.filter(follows), modern)}

  /* Built from other tokens: re-derived wherever a primitive is overridden. */
${rule(`:root,\n  ${scope}`, derived.filter(constant), modern)}
${rule(`:root,\n  ${anyTheme},\n  ${scope}`, derived.filter(follows), modern)}

  ${theme('light')} { color-scheme: light; }
  ${theme('dark')} { color-scheme: dark; }

  @media (prefers-reduced-motion: reduce) {
${rule(':root', motion, (t) => decl(t, t.reducedMotion), '    ')}
  }
}

/* Browsers without light-dark(): per-theme declarations. */
@supports not (color: light-dark(#000, #fff)) {
  @layer ${L} {
${rule(`:root,\n    ${theme('light')},\n    ${scope}`, themed, perTheme('light'), '    ')}

    @media (prefers-color-scheme: dark) {
${rule(`:root:not(${theme('light')}),\n      ${scope}:not(${theme('light')})`, themed, perTheme('dark'), '      ')}
    }

${rule(`${theme('light')},\n    ${theme('light')} ${scope}`, themed, perTheme('light'), '    ')}

${rule(`${theme('dark')},\n    ${theme('dark')} ${scope}`, themed, perTheme('dark'), '    ')}
  }
}

/* Windows high contrast and other forced-colors modes. */
@layer ${L} {
  @media (forced-colors: active) {
${rule(`:root,\n    ${anyTheme},\n    ${scope}`, hc, (t) => decl(t, t.hc), '    ')}
  }
}
`.replace(/\n{3,}/g, '\n\n');
}
