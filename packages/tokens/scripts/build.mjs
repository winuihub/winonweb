#!/usr/bin/env node
/**
 * Build the tokens package: dist/css, dist/js, dist/json.
 *
 *   node scripts/build.mjs [--prefix win]
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import definitions from '../src/tokens/index.mjs';
import { source } from '../src/winui/snapshot.mjs';
import { createModel } from './lib/model.mjs';
import { emitCss } from './emit/css.mjs';
import { emitJs } from './emit/js.mjs';
import { emitDtcg } from './emit/dtcg.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const argPrefix = process.argv.indexOf('--prefix');
const prefix = argPrefix > 0 ? process.argv[argPrefix + 1] : 'win';
if (!/^[a-z][a-z0-9]*$/.test(prefix)) throw new Error(`Bad prefix: ${prefix}`);

const model = createModel(definitions);
const banner = `/*! ${pkg.name} v${pkg.version} | WinUI 3 design tokens | values from ${source.label} | generated, do not edit */`;

const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
for (const d of ['css', 'js', 'json']) mkdirSync(join(dist, d), { recursive: true });
const write = (rel, text) => writeFileSync(join(dist, rel), text.replace(/\r\n/g, '\n'));

// CSS
const tokensCss = emitCss(model, { prefix, banner });
const baseSrc = readFileSync(join(root, 'src/css/base.css'), 'utf8');
const baseCss = `${banner}\n${prefix === 'win' ? baseSrc : baseSrc.replace(/(--|\.|data-|@layer )win([-.])/g, `$1${prefix}$2`)}`;
write('css/tokens.css', tokensCss);
write('css/base.css', baseCss);
write('css/index.css', `${tokensCss}\n${baseCss.replace(banner + '\n', '')}`);

copyFileSync(join(root, 'src/fonts/winonweb-icons.woff2'), join(dist, 'css/winonweb-icons.woff2'));

// JS
const { js, dts } = emitJs(model, { prefix, banner });
write('js/tokens.mjs', js);
write('js/tokens.d.ts', dts);
for (const f of ['accent.mjs', 'accent.d.ts', 'color.mjs', 'motion.mjs', 'motion.d.ts', 'theme.mjs', 'theme.d.ts']) copyFileSync(join(root, 'src/js', f), join(dist, 'js', f));

// DTCG JSON
for (const theme of ['light', 'dark']) {
  write(`json/tokens.${theme}.json`, emitDtcg(model, { prefix, theme, source: source.label }));
}

const count = (pred) => model.tokens.filter(pred).length;
console.log(`built ${model.tokens.length} tokens (${count((t) => t.type === 'color')} colors, ` +
  `${count((t) => t.themed)} themed, ${count((t) => t.hc)} with high-contrast values) -> ${dist}`);
