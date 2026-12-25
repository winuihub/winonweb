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
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { readControls } from './lib/controls.mjs';
import { gallery, guide, readElements, tokens, unions, visible } from './lib/guide.mjs';
import { EVERYWHERE, NAMES, TYPES } from './lib/winui-names.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const PLUGIN = 'plugins/winui-prototype/';
const PROTOTYPE = `${PLUGIN}skills/prototype/`;
const NATIVE = `${PLUGIN}skills/build-native/`;
const { version } = JSON.parse(read('packages/components/package.json'));

/** For apps that use the packages. Its guides are in the packages: scripts/guides.mjs. */
const APPS = 'plugins/winonweb/';
const APP = `${APPS}skills/build-app/`;
/** They have the plugin's own version, which goes up with every change of a skill. */
const MANIFESTS = [PLUGIN, APPS].map((plugin) => [`${plugin}plugin.json`, `${plugin}.claude-plugin/plugin.json`]);
const LOADERS = [`${PROTOTYPE}assets/starter.html`, `${PROTOTYPE}SKILL.md`];
/** The addresses that have the version in them, on the CDN and on jsDelivr. */
const ADDRESS = /(cdn\.winuihub\.com\/winonweb\/|@winonweb\/\w+@)([^/"]+)(?=\/)/g;

function check() {
  const problems = [];
  for (const files of MANIFESTS) {
    if (new Set(files.map((file) => JSON.parse(read(file)).version)).size > 1) problems.push(`${files.join(' and ')}: not the same version`);
  }
  if (read(`${PROTOTYPE}scripts/check.mjs`) !== read(`${APP}scripts/check.mjs`)) problems.push(`${APP}scripts/check.mjs: not the same as the one of prototype`);
  if (JSON.parse(read(`${PROTOTYPE}scripts/elements.json`)).version !== version) problems.push(`${PROTOTYPE}: written for another version`);
  for (const file of LOADERS) {
    for (const [url, , loaded] of read(file).matchAll(ADDRESS)) if (loaded !== version) problems.push(`${file}: loads ${url}`);
  }

  // Two marketplaces have to offer the plugins, and an agent finds a skill by its front matter.
  for (const file of ['.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json']) {
    const offered = JSON.parse(read(file)).plugins.map((p) => p.name);
    for (const name of ['winui-prototype', 'winonweb']) if (!offered.includes(name)) problems.push(`${file}: without the plugin ${name}`);
  }
  for (const [skill, folder] of [['prototype', PROTOTYPE], ['build-native', NATIVE], ['build-app', APP]]) {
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
  console.log(problems.length ? problems.join('\n') : `the plugins winui-prototype and winonweb are complete, for ${version}`);
  process.exitCode = problems.length ? 1 : 0;
}

async function build() {
  const { categories } = await gallery();
  const elements = readElements();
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

  write(`${PROTOTYPE}references/tokens.md`, tokens(version));

  write(`${NATIVE}references/controls.md`, names([...elements.values()].sort((a, b) => (a.tagName < b.tagName ? -1 : 1)), camel));

  for (const file of LOADERS) write(file, read(file).replace(ADDRESS, `$1${version}`).trimEnd());
  console.log(`the plugin winui-prototype is written for ${version}`);
}

function write(path, text) {
  writeFileSync(new URL(path, root), `${text}\n`);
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
