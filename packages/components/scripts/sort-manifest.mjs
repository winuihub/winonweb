/**
 * Sort the modules of custom-elements.json by path: the analyzer's order changes from build to build.
 * Drop the event "name" that it makes of `new CustomEvent(name)` in a helper.
 * What a control has from a generic base, such as ListViewBase<WinGridViewItem, WinGridViewGroup>, gets the
 * control's own types: the analyzer takes over the base's, `Item` and a plain CustomEvent.
 * And add the names to restyle each control by (src/base/brushes.ts), which only the built styles have
 * in full: every custom property with a fallback that is not a token. Build before this.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { cssNames } from '@winonweb/tokens';
import * as components from '../dist/index.js';

const file = new URL('../custom-elements.json', import.meta.url);
const manifest = JSON.parse(readFileSync(file, 'utf8'));
manifest.modules.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

const tokens = new Set(Object.values(cssNames));
/** `var(--win-name, fallback)`, whose fallback may have parentheses in parentheses. */
const NAMED = /var\((--win-[\w-]+),\s*((?:[^()]|\((?:[^()]|\([^()]*\))*\))+)\)/g;
/** `--win-button-background-pointer-over` is WinUI's ButtonBackgroundPointerOver. */
const key = (name) => name.replace('--win-', '').replace(/(?:^|-)(\w)/g, (_, letter) => letter.toUpperCase());
const BRUSH = /(?:Background|Foreground|Brush|HighlightColor|Fill|Stroke|Chevron|Separator|TopOverlay)/;

function ownTypes(d, source) {
  const item = new RegExp(`class ${d.name} extends \\w+<(\\w+)`).exec(source)?.[1];
  if (!item) return;
  for (const m of d.members ?? []) if (m.type) m.type.text = m.type.text.replace(/\bItem\b/g, item);
  for (const [, type, name] of source.matchAll(/@fires \{(.+?)\} (\w+)/g))
    for (const e of d.events ?? []) if (e.name === name) e.type = { text: type };
}

for (const module of manifest.modules) {
  for (const d of module.declarations ?? []) {
    if (d.events) d.events = d.events.filter((e) => e.name !== 'name');
    if (!d.tagName) continue;
    ownTypes(d, readFileSync(new URL(`../${module.path.replace(/^\//, '')}`, import.meta.url), 'utf8'));
    const css = (components[d.name]?.elementStyles ?? []).map((s) => s.cssText).join('\n');
    if (!css) throw new Error(`no styles of ${d.name} in dist: build first`);
    const documented = new Set((d.cssProperties ?? []).map((p) => p.name));
    const brushes = new Map();
    for (const [, name, fallback] of css.matchAll(NAMED)) {
      if (tokens.has(name) || documented.has(name) || !BRUSH.test(key(name))) continue;
      // The first one, but not the solid color that stands in for acrylic.
      if (!brushes.has(name) || brushes.get(name).endsWith('-fallback)')) brushes.set(name, fallback.trim());
    }
    if (brushes.size) {
      d.cssProperties ??= [];
      for (const [name, fallback] of brushes) d.cssProperties.push({ name, default: fallback, description: `WinUI ${key(name)}` });
    }
  }
}
writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
