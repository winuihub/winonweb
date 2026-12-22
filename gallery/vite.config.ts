import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { apiPlugin } from './scripts/api-plugin.ts';

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: at('.'),
  // Relative, so that the build works from any folder of a site.
  base: './',
  plugins: [apiPlugin(at('../packages/components/'))],
  resolve: {
    // The components' source: an edit there shows here at once, without a build.
    alias: { '@winonweb/components': at('../packages/components/src/index.ts') },
  },
  server: { port: 5175, strictPort: true, fs: { allow: [at('..')] } },
  build: { target: 'es2022' },
});
