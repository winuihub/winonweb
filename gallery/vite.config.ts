import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { apiPlugin } from './scripts/api-plugin.ts';

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The licenses of what the gallery is made from, beside it. winuihub.com/attribution/ links to them. */
const notices: Plugin = {
  name: 'gallery-notices',
  generateBundle() {
    const source = readFileSync(at('../packages/components/THIRD-PARTY-NOTICES.md'), 'utf8');
    this.emitFile({ type: 'asset', fileName: 'THIRD-PARTY-NOTICES.txt', source });
  },
};

export default defineConfig({
  root: at('.'),
  // Relative, so that the build works from any folder of a site.
  base: './',
  plugins: [apiPlugin(at('../packages/components/')), notices],
  resolve: {
    // The components' source: an edit there shows here at once, without a build.
    alias: { '@winonweb/components': at('../packages/components/src/index.ts') },
  },
  server: { port: 5175, strictPort: true, fs: { allow: [at('..')] } },
  build: { target: 'es2022' },
});
