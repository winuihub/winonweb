import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import definitions from '../src/tokens/index.mjs';
import { colors as winuiColors } from '../src/winui/snapshot.mjs';
import { createModel } from '../scripts/lib/model.mjs';
import { emitCss } from '../scripts/emit/css.mjs';
import { argbToHex, composite, parseHex } from '../src/js/color.mjs';
import { accentPalette, DEFAULT_ACCENT } from '../src/js/accent.mjs';
import * as built from '../dist/js/tokens.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = (p) => readFileSync(join(root, 'dist', p), 'utf8');
const model = createModel(definitions);
const tok = (name) => model.byName.get(name);
const L = (name) => model.resolve(tok(name), 'light');
const D = (name) => model.resolve(tok(name), 'dark');

test('every WinUI theme color in the snapshot is a token with the exact WinUI values', () => {
  for (const [key, c] of Object.entries(winuiColors)) {
    const t = model.tokens.find((x) => x.winui === key);
    assert.ok(t, `no token for ${key}`);
    assert.equal(t.light, argbToHex(c.light), `${key} light`);
    assert.equal(t.dark, argbToHex(c.dark), `${key} dark`);
  }
});

test('tokens render the colors measured in the running WinUI Gallery', () => {
  // gallery/measurements.md in the reference folder: flat fills sampled from screenshots.
  const micaLight = L('solid-background-fill-color-base');
  const micaDark = D('solid-background-fill-color-base');
  assert.equal(micaLight, '#f3f3f3');
  assert.equal(micaDark, '#202020');
  assert.equal(composite(L('layer-fill-color-default'), micaLight), '#f9f9f9');
  assert.equal(composite(L('subtle-fill-color-secondary'), micaLight), '#eaeaea');
  assert.equal(composite(L('control-fill-color-default'), micaLight), '#fbfbfb');
  assert.equal(composite(D('control-fill-color-default'), micaDark), '#2d2d2d');
  assert.equal(L('accent-fill-color-default'), '#0067c0');
  assert.equal(D('accent-fill-color-default'), '#4cc2ff');
});

test('accent-derived tokens follow WinUI brush definitions', () => {
  assert.equal(L('accent-text-fill-color-primary'), '#003e92'); // SystemAccentColorDark2
  assert.equal(D('accent-text-fill-color-primary'), '#99ebff'); // SystemAccentColorLight3
  assert.equal(L('accent-fill-color-secondary'), '#0067c0e6'); // Dark1 @ 0.9
  assert.equal(D('accent-fill-color-tertiary'), '#4cc2ffcc'); // Light2 @ 0.8
  assert.equal(L('system-fill-color-attention'), '#0078d4'); // base in light, not Dark1
  assert.equal(D('system-fill-color-attention'), '#4cc2ff');
});

test('every token that depends on the theme is declared wherever a theme is set', () => {
  // A build that rewrites light-dark() settles a token where it is declared: on :root alone, a
  // theme on a part of the page would change nothing there.
  const rules = [...dist('css/tokens.css').split('@supports not')[0].matchAll(/([^{}]*)\{([^{}]*)\}/g)];
  const themes = rules.filter(([, selector]) => selector.includes('[data-win-theme],')).map(([, , body]) => body).join('')
    + rules.filter(([, selector]) => selector.trim().endsWith('[data-win-theme]')).map(([, , body]) => body).join('');
  for (const t of model.tokens) {
    assert.equal(themes.includes(` --win-${t.name}: `), model.followsTheme(t), t.name);
  }
  for (const name of ['solid-background-fill-color-base', 'accent-fill-color-default', 'elevation-flyout']) assert.ok(model.followsTheme(tok(name)), name);
  for (const name of ['accent-base', 'type-body', 'corner-radius-control']) assert.ok(!model.followsTheme(tok(name)), name);
});

test('elevation borders put the second stroke on the WinUI edge per theme', () => {
  assert.equal(L('control-elevation-border-color-bottom'), L('control-stroke-color-secondary'));
  assert.equal(L('control-elevation-border-color-top'), L('control-stroke-color-default'));
  assert.equal(D('control-elevation-border-color-top'), D('control-stroke-color-secondary'));
  assert.equal(D('control-elevation-border-color-bottom'), D('control-stroke-color-default'));
  assert.equal(L('text-control-elevation-border-color-bottom'), '#00000072');
  for (const T of [L, D]) {
    assert.equal(T('circle-elevation-border-color-top'), T('control-stroke-color-default'));
    assert.equal(T('circle-elevation-border-color-bottom'), T('control-stroke-color-secondary'));
  }
});

test('each of WinUI\'s gradient borders has a class', () => {
  const css = dist('css/base.css');
  for (const name of ['control', 'accent-control', 'text-control', 'circle']) {
    assert.match(css, new RegExp(`\\.win-${name}-elevation-border \\{`), name);
  }
});

test('type ramp matches WinUI (size / line height)', () => {
  const ramp = { caption: [12, 16], body: [14, 20], 'body-large': [18, 24], subtitle: [20, 28], title: [28, 36], 'title-large': [40, 52], display: [68, 92] };
  for (const [name, [size, lh]] of Object.entries(ramp)) {
    assert.equal(L(`font-size-${name}`), `${size}px`, name);
    assert.equal(L(`line-height-${name}`), `${lh}px`, name);
  }
  assert.match(built.light.typeBodyStrong, /^600 14px\/20px "WinOnWeb Segoe UI Variable Text", "Segoe UI Variable Text"/);
  assert.match(built.light.typeCaption, /^400 12px\/16px "WinOnWeb Segoe UI Variable Caption", "Segoe UI Variable Small"/);
});

test('each optical role is a document-level alias with a fixed opsz (WinUI: opsz = size in pt)', () => {
  const css = readFileSync(new URL('../dist/css/tokens.css', import.meta.url), 'utf8');
  const faces = [...css.matchAll(/@font-face \{\s*font-family: "([^"]+)";\s*src: local\("([^"]+)"\);[^}]*"opsz" ([\d.]+);/g)]
    .map(([, fam, local, opsz]) => [fam, local, Number(opsz)]);
  assert.deepEqual(faces, [
    ['WinOnWeb Segoe UI Variable Small', 'Segoe UI Variable Small', 8],
    ['WinOnWeb Segoe UI Variable Caption', 'Segoe UI Variable Small', 9],
    ['WinOnWeb Segoe UI Variable Text', 'Segoe UI Variable Text', 10.5],
    ['WinOnWeb Segoe UI Variable Display', 'Segoe UI Variable Display', 36],
  ]);
  // Outside any @layer or rule: @font-face must be top-level to register.
  assert.ok(css.indexOf('@font-face') < css.indexOf('@layer'));
});

test('metrics come from WinUI resources', () => {
  assert.equal(L('corner-radius-control'), '4px');
  assert.equal(L('corner-radius-overlay'), '8px');
  // WinUI 11,5,11,6 and 10,5,6,6 with 1px off the bottom for the 20px CSS line box
  // (Gallery-measured: 32px controls, same ink position).
  assert.equal(L('button-padding'), '5px 11px');
  assert.equal(L('text-control-padding'), '5px 6px 5px 10px');
  // Root generic.xaml value (11,8,11,9), not the theme dictionaries' legacy 11,9,11,10;
  // 1px off the bottom for the CSS line box.
  assert.equal(L('menu-item-padding'), '8px 11px');
  assert.equal(L('checkbox-padding'), '5px 0px 0px 8px');
  assert.equal(L('checkbox-min-width'), '120px');
  assert.equal(L('checkbox-height'), '32px');
  assert.equal(L('checkbox-glyph-size'), '12px');
  assert.equal(L('flyout-padding'), '15px 16px 17px 16px');
  assert.equal(L('dialog-padding'), '24px');
  assert.equal(L('duration-fast'), '167ms');
  assert.deepEqual(L('easing-fast-out-slow-in'), [0, 0, 0, 1]);
});

test('accent palette generator reproduces the Windows default palette', () => {
  const p = accentPalette(DEFAULT_ACCENT.base);
  for (const [step, hex] of Object.entries(DEFAULT_ACCENT)) {
    const a = parseHex(p[step]);
    const b = parseHex(hex);
    for (const ch of ['r', 'g', 'b']) assert.ok(Math.abs(a[ch] - b[ch]) <= 1, `${step}.${ch}: ${p[step]} vs ${hex}`);
  }
  // Other hues: ordered light to dark and valid hex.
  for (const base of ['#e81123', '#107c10', '#ffb900', '#881798', '#767676']) {
    const q = accentPalette(base);
    const lum = (h) => { const c = parseHex(h); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
    const order = ['light3', 'light2', 'light1', 'base', 'dark1', 'dark2', 'dark3'].map((s) => lum(q[s]));
    for (let i = 1; i < order.length; i++) assert.ok(order[i] <= order[i - 1] + 0.5, `${base} not ordered: ${JSON.stringify(q)}`);
  }
});

test('tokens.css declares every token once in the modern path, plus fallbacks', () => {
  const css = dist('css/tokens.css');
  const modern = css.split('/* Browsers without light-dark()')[0];
  for (const t of model.tokens) {
    const n = modern.split(`--win-${t.name}:`).length - 1;
    const expected = 1 + (t.reducedMotion !== undefined ? 1 : 0);
    assert.equal(n, expected, `--win-${t.name} declared ${n}x in modern block`);
  }
  assert.match(css, /@supports not \(color: light-dark\(#000, #fff\)\)/);
  assert.match(css, /@media \(forced-colors: active\)/);
  assert.equal(css.split('{').length, css.split('}').length, 'unbalanced braces');
});

test('the prefix is configurable end to end', () => {
  const css = emitCss(model, { prefix: 'fx', banner: '' });
  assert.ok(!css.includes('--win-') && !css.includes('data-win-'), 'win leaked into a custom prefix');
  assert.match(css, /--fx-accent-fill-color-default: light-dark\(var\(--fx-accent-dark-1\)/);
});

test('JS output exposes every token', () => {
  assert.equal(Object.keys(built.cssVars).length, model.tokens.length);
  assert.equal(built.cssVars.textFillColorPrimary, 'var(--win-text-fill-color-primary)');
  assert.equal(built.light.textFillColorPrimary, '#000000e4');
  assert.equal(built.dark.accentFillColorDefault, '#4cc2ff');
  assert.equal(built.winui.textFillColorPrimary, 'TextFillColorPrimary');
});

test('DTCG files hold every token and every alias resolves', () => {
  for (const theme of ['light', 'dark']) {
    const doc = JSON.parse(dist(`json/tokens.${theme}.json`));
    const paths = new Set();
    const aliases = [];
    (function walk(node, path) {
      if (node && typeof node === 'object' && '$value' in node) {
        paths.add(path.join('.'));
        JSON.stringify(node.$value, (k, v) => {
          if (typeof v === 'string' && /^\{.+\}$/.test(v)) aliases.push([path.join('.'), v.slice(1, -1)]);
          return v;
        });
        if (node.$type === 'color' && typeof node.$value === 'object') {
          assert.equal(node.$value.colorSpace, 'srgb');
          assert.equal(node.$value.components.length, 3);
        }
        return;
      }
      for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) walk(v, [...path, k]);
    })(doc, []);
    assert.equal(paths.size, model.tokens.length, `${theme}: token count`);
    for (const [from, to] of aliases) assert.ok(paths.has(to), `${theme}: ${from} -> missing ${to}`);
  }
});
