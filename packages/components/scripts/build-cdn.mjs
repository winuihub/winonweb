/**
 * dist/cdn: every control, Lit and the tokens in one script and one stylesheet, for pages without a
 * build. unpkg and jsDelivr serve it out of the npm package, and any other server can, from a copy of
 * the folder. Runs after the build of the controls, on what that made.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const pkg = fileURLToPath(new URL('../', import.meta.url));
const { version } = JSON.parse(readFileSync(`${pkg}package.json`, 'utf8'));
const banner = `/*! WinOnWeb ${version} | MIT | Contains Lit, BSD-3-Clause | Licenses: LICENSE and THIRD-PARTY-NOTICES.md beside this file */\n`;

const id = '\0cdn';
const out = await build({
  root: pkg,
  base: './',
  configFile: false,
  logLevel: 'warn',
  plugins: [
    {
      name: 'cdn',
      resolveId: (source) => (source === 'cdn' ? id : undefined),
      load: (from) => (from === id ? `import '@winonweb/tokens/index.css'; export * from '${pkg.replaceAll('\\', '/')}dist/index.js';` : undefined),
    },
  ],
  build: {
    target: 'es2022',
    write: false,
    assetsInlineLimit: 0,
    modulePreload: false,
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      input: 'cdn',
      preserveEntrySignatures: 'strict',
      output: { assetFileNames: '[name][extname]' },
    },
  },
});
const files = [out].flat().flatMap((o) => o.output);

mkdirSync(`${pkg}dist/cdn`, { recursive: true });
for (const [name, text] of [
  ['winonweb.js', files.find((f) => f.type === 'chunk').code],
  ['winonweb.css', files.find((f) => f.fileName.endsWith('.css')).source],
]) {
  writeFileSync(`${pkg}dist/cdn/${name}`, banner + text);
  console.log(`dist/cdn/${name}  ${(text.length / 1000).toFixed(0)} kB, ${(gzipSync(text).length / 1000).toFixed(0)} kB gzipped`);
}
// Beside the stylesheet, which asks for it where Segoe's icons are missing.
const font = files.find((f) => f.fileName.endsWith('.woff2'));
writeFileSync(`${pkg}dist/cdn/${font.fileName}`, font.source);
for (const name of ['LICENSE', 'THIRD-PARTY-NOTICES.md']) copyFileSync(`${pkg}${name}`, `${pkg}dist/cdn/${name}`);
