#!/usr/bin/env node
/**
 * Writes the parts of the plugin `winui-prototype` that say what the controls can do, for coding agents:
 * the guide to each group of controls, the table of WinUI's names, and what the check of a prototype
 * knows. Everything comes from custom-elements.json and the gallery's pages. Build the components first.
 *
 *   npm run skills:build            writes them
 *   npm run check:skills            is the plugin complete, and for the version of the packages?
 *
 * They belong to a version on npm and the CDN, which the prototypes load. So they do not follow the
 * components between two releases: docs/releasing.md says when to write them again.
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readControls } from './lib/controls.mjs';
import { EVERYWHERE, NAMES, TYPES } from './lib/winui-names.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const PLUGIN = 'plugins/winui-prototype/';
const PROTOTYPE = `${PLUGIN}skills/prototype/`;
const NATIVE = `${PLUGIN}skills/build-native/`;
const { version } = JSON.parse(read('packages/components/package.json'));

/** They have the plugin's own version, which goes up with every change of a skill. */
const MANIFESTS = [`${PLUGIN}plugin.json`, `${PLUGIN}.claude-plugin/plugin.json`];
const LOADERS = [`${PROTOTYPE}assets/starter.html`, `${PROTOTYPE}SKILL.md`];
/** The addresses that have the version in them, on the CDN and on jsDelivr. */
const ADDRESS = /(cdn\.winuihub\.com\/winonweb\/|@winonweb\/\w+@)([^/"]+)(?=\/)/g;

function check() {
  const problems = [];
  if (new Set(MANIFESTS.map((file) => JSON.parse(read(file)).version)).size > 1) problems.push(`${MANIFESTS.join(' and ')}: not the same version`);
  if (JSON.parse(read(`${PROTOTYPE}scripts/elements.json`)).version !== version) problems.push(`${PROTOTYPE}: written for another version`);
  for (const file of LOADERS) {
    for (const [url, , loaded] of read(file).matchAll(ADDRESS)) if (loaded !== version) problems.push(`${file}: loads ${url}`);
  }

  // Two marketplaces have to offer the plugin, and an agent finds a skill by its front matter.
  for (const file of ['.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json']) {
    if (!JSON.parse(read(file)).plugins.some((p) => p.name === 'winui-prototype')) problems.push(`${file}: without the plugin`);
  }
  for (const [skill, folder] of [['prototype', PROTOTYPE], ['build-native', NATIVE]]) {
    const text = read(`${folder}SKILL.md`).replaceAll('\r\n', '\n');
    const [, front = ''] = /^---\n([\s\S]*?)\n---\n/.exec(text) ?? [];
    const description = /^description: "?(.+?)"?$/m.exec(front)?.[1] ?? '';
    if (!front.includes(`name: ${skill}\n`)) problems.push(`${folder}SKILL.md: its name is not ${skill}`);
    if (!description || description.length > 1024) problems.push(`${folder}SKILL.md: a description of ${description.length} characters`);
    for (const [, link] of text.matchAll(/\]\(((?:references|assets|scripts)\/[^)#]+)\)/g)) {
      try {
        read(folder + link);
      } catch {
        problems.push(`${folder}SKILL.md: ${link} does not exist`);
      }
    }
  }
  console.log(problems.length ? problems.join('\n') : `the plugin winui-prototype is complete, for ${version}`);
  process.exitCode = problems.length ? 1 : 0;
}

async function build() {
  const { categories } = await gallery();
  const elements = new Map(
    JSON.parse(read('packages/components/custom-elements.json'))
      .modules.flatMap((m) => m.declarations ?? [])
      .filter((d) => d.tagName)
      .map((d) => [d.tagName, d]),
  );
  const camel = new Map(readControls().flatMap((c) => c.events.map((e) => [e.name, e.camel])));
  const values = unions();

  const controls = `${PROTOTYPE}references/controls/`;
  rmSync(new URL(controls, root), { recursive: true, force: true });
  mkdirSync(new URL(controls, root), { recursive: true });
  for (const category of categories) {
    const pages = category.controls.map((control) => guide(control, elements, values));
    write(`${controls}${category.id}.md`, [`# ${category.name}`, `For WinOnWeb ${version}. Written by a script: do not edit.`, ...pages].join('\n\n'));
  }

  const attributes = (d) => [...new Set([...(d.attributes ?? []).map((a) => a.name), ...d.members.map((m) => m.attribute)])].filter((name) => name && !name.startsWith('_')).sort();
  const flags = (d) => d.members.filter((m) => m.attribute && m.type?.text === 'boolean').map((m) => m.attribute);
  // The browser gives a radio group its `disabled`, as an element of a form: the manifest does not have it.
  elements.get('win-radio-group').attributes.push({ name: 'disabled' });
  const known = Object.fromEntries(
    [...elements].map(([tag, d]) => [tag, { attributes: attributes(d), flags: flags(d), slots: (d.slots ?? []).map((s) => s.name).filter(Boolean), events: (d.events ?? []).map((e) => e.name) }]),
  );
  write(`${PROTOTYPE}scripts/elements.json`, JSON.stringify({ version, elements: known }).replaceAll('"win-', '\n"win-'));

  write(`${PROTOTYPE}references/tokens.md`, tokens());

  write(`${NATIVE}references/controls.md`, names([...elements.values()].sort((a, b) => (a.tagName < b.tagName ? -1 : 1)), camel));

  for (const file of LOADERS) write(file, read(file).replace(ADDRESS, `$1${version}`).trimEnd());
  console.log(`the plugin winui-prototype is written for ${version}`);
}

/** The names of the tokens that a page may need. The rest are parts of the controls. */
function tokens() {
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
those for \`-pointer-over\` and \`-pressed\` too. The buttons (\`button\`, \`accent-button\`, \`subtle-button\`,
\`toggle-button\`, \`hyperlink-button\`, \`split-button\`), the text boxes (\`text-control\`) and \`navigation-view-item\` have
\`-background\`, \`-foreground\` and \`-border-brush\`. In XAML the same names go in the control's \`Resources\`.`,
  ].join('\n\n');
}

function write(path, text) {
  writeFileSync(new URL(path, root), `${text}\n`);
}

/** The gallery's pages, which are TypeScript. */
async function gallery() {
  const { build } = await import('vite');
  const [{ output }] = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, minify: false, lib: { entry: fileURLToPath(new URL('gallery/src/controls/index.ts', root)), formats: ['es'] } },
  });
  return import(`data:text/javascript;base64,${Buffer.from(output[0].code).toString('base64')}`);
}

/** The values of the types that are a choice of words: `ButtonAppearance`, standard, accent or subtle. */
function unions() {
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
function plain(text = '') {
  return text
    .replace(/\s+/g, ' ')
    .replace(/ \((?:WinUI|the toolkit)(?:'s)?[^()]*(?:\([^()]*\)[^()]*)*\)/g, '')
    .replace(/ WinUI [A-Z]\w+\.$/, '')
    .replace(/[\uE000-\uF8FF]/g, (c) => `&#x${c.codePointAt(0).toString(16).toUpperCase()};`)
    .trim();
}

/** What most controls have, and the front page of the guide explains. */
const COMMON = new Set(['disabled', 'name', 'form', 'isDisabled', 'label', 'required', 'input', 'shadowRootOptions', 'popupKind', 'role', 'defaultValue', 'defaultChecked', 'fraction', 'isVertical', 'select']);
/** Names for screen readers and tooltips, already in English. */
const WORDS = /(?:Label|Tooltip)$/;

const visible = (m) => (m.privacy ?? 'public') === 'public' && !m.static && !/^[_#]/.test(m.name) && m.description;

function guide(control, elements, values) {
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

function dedent(text) {
  const lines = text.replace(/^[ \t]*\n/, '').trimEnd().split('\n');
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.search(/\S/)));
  return lines.map((l) => l.slice(Number.isFinite(indent) ? indent : 0)).join('\n');
}

/** WinUI's name for what has another one on the web. */
function names(all, camel) {
  const capital = (word) => word[0].toUpperCase() + word.slice(1);
  const xaml = new Map(readControls().map((c) => [c.tag, c.name]));
  const parts = all.map((d) => {
    const mine = NAMES[d.tagName] ?? {};
    const rows = [];
    const row = (key, web, same, description = '', inverted = false) => {
      if (key in mine) {
        if (mine[key]) rows.push(`- ${web}: ${mine[key]}`);
        return;
      }
      if (EVERYWHERE.has(key)) return;
      const said = /(?:WinUI|toolkit)(?:'s)? ([A-Z]\w+)/.exec(description.replace(/\s+/g, ' '))?.[1] ?? same;
      if (said !== same || inverted) rows.push(`- ${web}: \`${said}\`${inverted ? ', inverted' : ''}`);
    };
    for (const m of d.members.filter(visible)) {
      if (m.kind === 'method') row(m.name, `\`${m.name}()\``, capital(m.name), m.description);
      else {
        // `no-close` says the opposite of its property, IsClosable.
        const inverted = m.type?.text === 'boolean' && m.default === 'true' && Boolean(m.attribute);
        row(m.name, `\`${m.attribute ?? m.name}\``, capital(m.name), m.description, inverted);
      }
    }
    // Some have an `open` property and an `open` event.
    for (const e of d.events ?? []) row(/^(open|close)$/.test(e.name) ? `event:${e.name}` : e.name, `event \`${e.name}\``, capital(camel.get(e.name) ?? e.name), e.description);
    for (const s of d.slots ?? []) row(`slot:${s.name}`, s.name ? `slot \`${s.name}\`` : 'its content', s.name ? capital(s.name.replace(/-(\w)/g, (_, c) => c.toUpperCase())) : 'Content', s.description);
    const type = TYPES[d.tagName] ?? `\`${xaml.get(d.tagName)}\``;
    return `## \`${d.tagName}\`: ${type}${rows.length ? `\n\n${[...new Set(rows)].join('\n')}` : ''}`;
  });
  return [
    "# WinUI's names",
    `For WinOnWeb ${version}. Written by a script: do not edit.`,
    `What is not listed has the same name in WinUI, in capitals: \`pane-title\` is \`PaneTitle\`.
Values too: \`left-compact\` is \`LeftCompact\`. "Inverted" means that the web attribute turns the property off:
\`no-settings\` is \`IsSettingsVisible="False"\`.

These are the same everywhere, and are not repeated:

| Web | WinUI |
| --- | --- |
| \`disabled\` | \`IsEnabled="False"\` |
| \`label\`, \`aria-label\` | \`AutomationProperties.Name\` |
| \`icon="&#xE80F;"\` | \`Icon\` with \`<FontIcon Glyph="&#xE80F;" />\`, unless the list says otherwise |
| \`header\`, \`description\`, and their slots | \`Header\`, \`Description\` |
| \`<win-tooltip>\` in a control | \`ToolTipService.ToolTip="..."\` on it |
| \`anchor="id"\` | the flyout goes in the element's \`Flyout\` or \`ContextFlyout\`; for a TeachingTip, \`Target="{x:Bind Name}"\` |
| \`input\` event | the change event of the control; for \`x:Bind\` of a text, \`UpdateSourceTrigger=PropertyChanged\` |
| \`name\`, \`value\` on a check box, \`required\`, \`<form>\` | nothing: keep the value in the view model and check it there |
| words such as \`close-label\`, \`more-label\`, \`add-tooltip\` | nothing: WinUI has them, in the user's language |`,
    ...parts,
  ].join('\n\n');
}

if (process.argv.includes('--check')) check();
else await build();
