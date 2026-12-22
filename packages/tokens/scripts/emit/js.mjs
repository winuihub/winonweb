/**
 * tokens.mjs + tokens.d.ts
 *
 * cssVars  live references for CSS-in-JS ('var(--win-text-fill-color-primary)'):
 *          they follow theme, accent and forced colors like the CSS does.
 * cssNames custom property names, for setProperty / getPropertyValue.
 * light / dark  fully resolved CSS values, for canvas, charts, emails and native code.
 * winui    the WinUI resource each token mirrors.
 */
import { camel, formatCss } from '../lib/model.mjs';

export function emitJs(model, { prefix, banner }) {
  const keys = model.tokens.map((t) => camel(t.name));
  const map = (fn) => Object.fromEntries(model.tokens.map((t) => [camel(t.name), fn(t)]));
  const resolved = (theme) => map((t) => formatCss(t.type, model.resolve(t, theme), prefix));
  const cssVars = map((t) => `var(--${prefix}-${t.name})`);
  const cssNames = map((t) => `--${prefix}-${t.name}`);
  const winui = Object.fromEntries(model.tokens.filter((t) => t.winui).map((t) => [camel(t.name), t.winui]));
  const meta = map((t) => ({
    name: t.name, group: t.group.join('/'), type: t.type, themed: t.themed,
    ...(t.description ? { description: t.description } : {}),
  }));
  const freeze = (o) => `Object.freeze(${JSON.stringify(o, null, 2)})`;

  const js = `${banner}
export const prefix = ${JSON.stringify(prefix)};

/** Live CSS references, e.g. \`background: cssVars.accentFillColorDefault\`. */
export const cssVars = ${freeze(cssVars)};

/** Custom property names, e.g. \`style.setProperty(cssNames.accentBase, '#e81123')\`. */
export const cssNames = ${freeze(cssNames)};

/** Resolved values in the light theme (default accent). */
export const light = ${freeze(resolved('light'))};

/** Resolved values in the dark theme (default accent). */
export const dark = ${freeze(resolved('dark'))};

/** The WinUI resource each token mirrors. */
export const winui = ${freeze(winui)};

/** Token name (kebab-case, unprefixed), group path, DTCG type and description, for docs tooling. */
export const meta = ${freeze(meta)};

export default { prefix, cssVars, cssNames, light, dark, winui, meta };
`;

  const lit = (o) => keys.map((k) => `  readonly ${k}: ${JSON.stringify(o[k])};`).join('\n');
  const dts = `${banner}
export type TokenName =\n${keys.map((k) => `  | '${k}'`).join('\n')};

export declare const prefix: ${JSON.stringify(prefix)};
export declare const cssVars: {\n${lit(cssVars)}\n};
export declare const cssNames: {\n${lit(cssNames)}\n};
export declare const light: Readonly<Record<TokenName, string>>;
export declare const dark: Readonly<Record<TokenName, string>>;
export declare const winui: Readonly<Partial<Record<TokenName, string>>>;

export interface TokenMeta {
  /** kebab-case name without prefix */
  name: string;
  /** group path, e.g. 'color/text' */
  group: string;
  /** DTCG type, or 'css' for raw CSS values */
  type: 'color' | 'dimension' | 'fontFamily' | 'fontWeight' | 'number' | 'duration' | 'cubicBezier' | 'shadow' | 'typography' | 'css';
  /** true when the value differs between light and dark */
  themed: boolean;
  description?: string;
}
export declare const meta: Readonly<Record<TokenName, Readonly<TokenMeta>>>;

declare const tokens: {
  prefix: typeof prefix;
  cssVars: typeof cssVars;
  cssNames: typeof cssNames;
  light: typeof light;
  dark: typeof dark;
  winui: typeof winui;
  meta: typeof meta;
};
export default tokens;
`;
  return { js, dts };
}
