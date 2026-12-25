/**
 * What the guides for coding agents have in common: those in the npm packages (scripts/guides.mjs) and
 * those of the plugin `winui-prototype` (scripts/skills.mjs). Everything comes from custom-elements.json
 * and the gallery's pages. Build the components first.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

/** Every element of the components, by its tag. */
export function readElements() {
  return new Map(
    JSON.parse(read('packages/components/custom-elements.json'))
      .modules.flatMap((m) => m.declarations ?? [])
      .filter((d) => d.tagName)
      .map((d) => [d.tagName, d]),
  );
}

/** The names of the tokens that a page may need. The rest are parts of the controls. */
export function tokens(version) {
  const css = read('packages/tokens/dist/css/tokens.css');
  const all = [...new Set([...css.matchAll(/^\s*--win-([\w-]+):/gm)].map((m) => m[1]))].sort();
  const parts = [
    ['Text and icons', /^(text-fill|text-on-accent|accent-text)/],
    ['Backgrounds', /^(card-background|layer-fill|solid-background|subtle-fill|control-fill|accent-fill|smoke-fill)/],
    ['Status', /^system-fill/],
    ['Borders and lines', /^(card-stroke|control-stroke|divider|surface-stroke)/],
    ['Type, for `font`', /^type-/],
    ['Space', /^space-/],
    ['Corners and shadows', /^(corner-radius|elevation)-/],
    ['Fonts', /^font-family/],
  ];
  return [
    '# Tokens',
    `For WinOnWeb ${version}. Written by a script: do not edit.`,
    'Write `--win-` before each name: `var(--win-text-fill-color-primary)`. The colors follow light, dark and high contrast.',
    ...parts.map(([title, names]) => `## ${title}\n\n${all.filter((n) => names.test(n)).map((n) => `\`${n}\``).join(', ')}`),
    `## Classes

- Borders with WinUI's raised edge, for something of your own: \`win-control-elevation-border\`, on an accent fill
  \`win-accent-control-elevation-border\`, on a text field \`win-text-control-elevation-border\`, on a circle
  \`win-circle-elevation-border\`. Give the fill as \`background-color\`, and the corners.
- Surfaces: \`win-mica\`, \`win-layer\`, \`win-card\`, \`win-acrylic\`. A line: \`<hr class="win-divider">\`.`,
    `## Other colors for a control

Seldom right: people expect Windows' own. Where it is, as for a button that deletes, use the name of WinUI's brush, on the
control or around it: ButtonForegroundPointerOver is \`--win-button-foreground-pointer-over\`. Each state has its own, so set
those for \`-pointer-over\` and \`-pressed\` too. Every control has such names, for each key of
WinUI's template: CheckBoxCheckBackgroundFillChecked is \`--win-check-box-check-background-fill-checked\`. The text boxes
share theirs (\`text-control\`). In XAML the same names go in the control's \`Resources\`.`,
  ].join('\n\n');
}

/** The gallery's pages, which are TypeScript. */
export async function gallery() {
  const { build } = await import('vite');
  const [{ output }] = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, minify: false, lib: { entry: fileURLToPath(new URL('gallery/src/controls/index.ts', root)), formats: ['es'] } },
  });
  return import(`data:text/javascript;base64,${Buffer.from(output[0].code).toString('base64')}`);
}

/** The values of the types that are a choice of words: `ButtonAppearance`, standard, accent or subtle. */
export function unions() {
  const found = new Map();
  const src = new URL('packages/components/src/', root);
  for (const file of readdirSync(src, { recursive: true }).filter((f) => f.endsWith('.ts'))) {
    const text = readFileSync(new URL(file.replaceAll('\\', '/'), src), 'utf8');
    for (const [, name, type] of text.matchAll(/export type (\w+) =([^;]+);/g)) {
      const words = [...type.matchAll(/'([^']+)'/g)].map((m) => m[1]);
      if (words.length && !type.replace(/'[^']*'|[|\s]/g, '')) found.set(name, words);
    }
  }
  return found;
}

/** One line, without the remarks on WinUI's names: those are in the other skill. */
export function plain(text = '') {
  return text
    .replace(/\s+/g, ' ')
    .replace(/ \((?:WinUI|the toolkit)(?:'s)?[^()]*(?:\([^()]*\)[^()]*)*\)/g, '')
    .replace(/ WinUI [A-Z]\w+\.$/, '')
    .replace(/[\uE000-\uF8FF]/g, (c) => `&#x${c.codePointAt(0).toString(16).toUpperCase()};`)
    .trim();
}

/** What most controls have, and the front page of the guide explains. */
export const COMMON = new Set(['disabled', 'name', 'form', 'isDisabled', 'label', 'required', 'input', 'shadowRootOptions', 'popupKind', 'role', 'defaultValue', 'defaultChecked', 'fraction', 'isVertical', 'select']);
/** Names for screen readers and tooltips, already in English. */
export const WORDS = /(?:Label|Tooltip)$/;

export const visible = (m) => (m.privacy ?? 'public') === 'public' && !m.static && !/^[_#]/.test(m.name) && m.description;

export function guide(control, elements, values) {
  const out = [`## ${control.name}`, control.about.split(/(?<=\.) /).filter((s) => !/gallery|every example here/i.test(s)).join(' ')];
  for (const tag of control.tags) {
    const d = elements.get(tag);
    const rows = [];
    // `label` is an accessible name everywhere but on the commands of a bar, where it shows.
    const own = (m) => !COMMON.has(m.name) || (m.name === 'label' && tag.startsWith('win-app-bar'));
    for (const m of d.members.filter(visible).filter(own)) {
      if (m.kind === 'method') {
        rows.push(`- method \`${m.name}(${(m.parameters ?? []).map((p) => p.name).join(', ')})\`: ${plain(m.description)}`);
        continue;
      }
      if (WORDS.test(m.name) && m.name !== 'label') continue;
      const type = (m.type?.text ?? '').replace(' | undefined', '');
      const words = values.get(type) ?? [...type.matchAll(/'([^']+)'/g)].map((x) => x[1]);
      const text = plain(m.description);
      const unsaid = words.some((w) => !text.includes(`\`${w}\``)) ? ` One of ${words.map((w) => `\`${w}\``).join(', ')}.` : '';
      const start = m.default && !/^(undefined|null|false|''|NaN|-?Number)/.test(m.default) && type !== 'boolean' ? ` Default ${m.default}.` : '';
      rows.push(`- ${m.attribute ? `\`${m.attribute}\`` : `property \`${m.name}\``}: ${text}${unsaid}${start}`);
    }
    for (const e of d.events ?? []) rows.push(`- event \`${e.name}\`: ${plain(e.description)}`);
    for (const s of d.slots ?? []) if (s.name !== 'description') rows.push(`- ${s.name ? `slot \`${s.name}\`` : 'content'}: ${plain(s.description)}`);
    out.push(`### \`<${tag}>\``, rows.join('\n') || 'Nothing to set.');
  }
  const example = control.examples[0];
  const at = Object.fromEntries((example.options ?? []).map((o) => [o.name, o.value]));
  const code = [['html', example.html], ['js', example.js]].map(([language, text]) => {
    const source = dedent(typeof text === 'function' ? text(at) : (text ?? ''));
    return source && `\`\`\`${language}\n${source}\n\`\`\``;
  });
  return [...out, ...code.filter(Boolean)].join('\n\n');
}

export function dedent(text) {
  const lines = text.replace(/^[ \t]*\n/, '').trimEnd().split('\n');
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.search(/\S/)));
  return lines.map((l) => l.slice(Number.isFinite(indent) ? indent : 0)).join('\n');
}
