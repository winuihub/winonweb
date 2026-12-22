#!/usr/bin/env node
/**
 * Does a production build of an app keep what registers each control, and only that? A bundler
 * drops files without side effects, so a wrong `sideEffects` leaves elements that do nothing, and
 * no test of the source shows it. Build the packages first, then: `npm run check:bundle`.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { byEntry, readControls } from './lib/controls.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { build } = await import(pathToFileURL(createRequire(import.meta.url).resolve('vite')).href);
const controls = readControls();
const problems = [];

/** The tags that are defined in the production build of an app with this code. */
async function tagsOf(code) {
  const id = '\0app';
  const out = await build({
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: [{ name: 'app', resolveId: (source) => (source === 'app' ? id : undefined), load: (from) => (from === id ? code : undefined) }],
    build: { write: false, minify: false, rolldownOptions: { input: 'app', external: /^(react|vue|lit|@lit)(\/|$)/ } },
  });
  const text = [out].flat().flatMap((o) => o.output).map((file) => file.code ?? '').join('\n');
  return new Set([...text.matchAll(/customElements\.define\(["']([^"']+)/g)].map((m) => m[1]));
}

const missing = (tags, list) => list.filter((c) => !tags.has(c.tag)).map((c) => c.tag);
const report = (what, gone) => gone.length && problems.push(`${what}: a build loses ${gone.join(', ')}`);

report(`import '@winonweb/components'`, missing(await tagsOf(`import '@winonweb/components';`), controls));
for (const [entry, list] of byEntry(controls)) {
  report(`import '@winonweb/components/${entry}.js'`, missing(await tagsOf(`import '@winonweb/components/${entry}.js';`), list));
  for (const pkg of ['react', 'vue']) {
    const names = list.map((c) => c.name).join(', ');
    report(`@winonweb/${pkg}, ${names}`, missing(await tagsOf(`import { ${names} } from '@winonweb/${pkg}'; console.log(${names});`), list));
  }
}

// One control brings itself and what it is made of, not the rest.
for (const pkg of ['react', 'vue']) {
  const tags = await tagsOf(`import { Button } from '@winonweb/${pkg}'; console.log(Button);`);
  if (tags.size !== 1) problems.push(`@winonweb/${pkg}, Button alone: a build also has ${[...tags].join(', ')}`);
}

// The file for CDNs: all of them, and nothing left to import.
const cdn = readFileSync(new URL('../packages/components/dist/cdn/winonweb.js', import.meta.url), 'utf8');
const lost = controls.filter((c) => !new RegExp(`customElements\\.define\\(["'\`]${c.tag}["'\`]`).test(cdn)).map((c) => c.tag);
if (lost.length) problems.push(`dist/cdn/winonweb.js: without ${lost.join(', ')}`);
if (/\bfrom\s*["']|\bimport\s*["'(]/.test(cdn)) problems.push('dist/cdn/winonweb.js: imports another file');

console.log(problems.length ? problems.join('\n') : `${controls.length} elements, all kept by a production build`);
process.exitCode = problems.length ? 1 : 0;
