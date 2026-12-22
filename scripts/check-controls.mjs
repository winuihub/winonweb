#!/usr/bin/env node
/**
 * Is every control registered everywhere? Run it after adding one: `npm run check:controls`.
 * Build the components first, so that custom-elements.json is current.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { readControls } from './lib/controls.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const list = (path) => readdirSync(new URL(path, root)).filter((f) => f.endsWith('.ts'));
const problems = [];
const typed = readdirSync(new URL('packages/components/src/', root), { recursive: true })
  .filter((f) => f.endsWith('.ts'))
  .map((f) => read(`packages/components/src/${f.replaceAll('\\', '/')}`))
  .join('\n');

const pkg = JSON.parse(read('packages/components/package.json'));
const vite = read('packages/components/vite.config.ts');
const index = read('packages/components/src/index.ts');
const demo = read('packages/components/demo/index.html');
const readme = read('README.md');
const componentsReadme = read('packages/components/README.md');
const gallery = list('gallery/src/controls/').map((f) => read(`gallery/src/controls/${f}`)).join('\n');
const manifest = JSON.parse(read('packages/components/custom-elements.json'));
const described = new Set(manifest.modules.flatMap((m) => (m.declarations ?? []).map((d) => d.tagName)));
const listed = new Set([...gallery.matchAll(/tags: \[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((t) => t[1])));

let elements = 0;
for (const file of list('packages/components/src/').filter((f) => f !== 'index.ts')) {
  const name = file.slice(0, -3);
  const tags = [...read(`packages/components/src/${file}`).matchAll(/customElements\.define\('([^']+)'/g)].map((m) => m[1]);
  if (!tags.length) continue;
  elements += tags.length;
  const need = (ok, where) => ok || problems.push(`${name}: not in ${where}`);
  need(pkg.exports[`./${name}.js`], 'package.json exports');
  need(pkg.sideEffects.includes(`./dist/${name}.js`), 'package.json sideEffects');
  need(vite.includes(`src/${file}\``), 'vite.config.ts entries');
  need(index.includes(`'./${name}.js'`), 'src/index.ts');
  need(tags.some((t) => new RegExp(`<${t}[\\s>]`).test(demo)), 'demo/index.html');
  need(componentsReadme.includes(`| \`${name}.js\` |`), 'packages/components/README.md');
  for (const tag of tags) {
    if (!componentsReadme.includes(`\`<${tag}>\``)) problems.push(`${tag}: not in packages/components/README.md`);
    if (!described.has(tag)) problems.push(`${tag}: not in custom-elements.json`);
    if (!listed.has(tag)) problems.push(`${tag}: on no gallery page`);
    if (!typed.includes(`    '${tag}': Win`)) problems.push(`${tag}: not in HTMLElementTagNameMap`);
  }
}
for (const [, name] of gallery.matchAll(/^ +name: '([A-Z]\w+)',\n(?: +isNew: true,\n)? +glyph: \w+,\n +summary:/gm)) {
  if (!readme.includes(name)) problems.push(`${name}: not in README.md`);
}

// Every icon that the controls and the gallery use, also in examples, has to be in the font for systems
// without Segoe's.
const codes = (text) => [...text.matchAll(/(?:\\u|&#x|\\|0x)([ef][0-9a-f]{3})\b/gi)].map((m) => parseInt(m[1], 16));
const font = new Set(codes(read('packages/tokens/scripts/make-icon-font.py')));
const pages = readdirSync(new URL('gallery/src/', root), { recursive: true }).filter((f) => /\.(ts|css)$/.test(f));
const used = [typed, ...pages.map((f) => read(`gallery/src/${f.replaceAll('\\', '/')}`)), read('gallery/index.html')].flatMap(codes);
for (const code of new Set(used)) {
  if (!font.has(code)) problems.push(`icon ${code.toString(16).toUpperCase()}: not in packages/tokens/scripts/make-icon-font.py`);
}

// The React and Vue packages are made from this. It throws at an event or a type it does not know.
try {
  const wrapped = readControls().length;
  if (wrapped !== elements) problems.push(`React and Vue have ${wrapped} components, and there are ${elements} elements`);
} catch (error) {
  problems.push(error.message);
}

console.log(problems.length ? problems.join('\n') : `${elements} elements, all registered`);
process.exitCode = problems.length ? 1 : 0;
