#!/usr/bin/env node
/**
 * Writes `guides/` into the npm packages: what a coding agent, or a person, needs to build an app with the
 * version that is installed. The last step of `npm run build`.
 *
 *   README.md        how to start, what is the same for all controls, and the list of guides
 *   app-shell.md ... the topics, by hand, from scripts/guides/<package> and scripts/guides/all
 *   controls/*.md    a guide to each control, from custom-elements.json and the gallery, in the
 *                    language of the package: HTML, JSX or a template of Vue's
 *
 * An example that needs more than markup is a file in scripts/guides/<package>/examples, with the name of the
 * control's page in the gallery. `npm run check:guides` compiles all of them.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { readControls } from './lib/controls.mjs';
import { dialect, packageGuide } from './lib/dialects.mjs';
import { gallery, readElements, tokens, unions } from './lib/guide.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n');
const { version } = JSON.parse(read('packages/components/package.json'));

const elements = readElements();
const controls = readControls();
const values = unions();
const { categories } = await gallery();

/** The icons that every system has: the list is in the script that makes their font. */
function icons() {
  const [, list] = /ICONS = \{([\s\S]*?)\n\}/.exec(read('packages/tokens/scripts/make-icon-font.py'));
  return [...list.matchAll(/0x([\dA-F]{4}): "([^"]+)"/g)].map(([, hex, name]) => `${name.replaceAll('_', ' ')} \`${hex}\``).join(', ');
}

for (const name of ['components', 'react', 'vue']) {
  const out = new URL(`packages/${name}/guides/`, root);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(new URL('controls/', out), { recursive: true });
  const write = (path, text) => writeFileSync(new URL(path, out), `${text.trimEnd()}\n`);
  const language = dialect(name, elements, controls);

  const rows = [];
  for (const category of categories) {
    for (const control of category.controls.filter((c) => c.tags.length)) {
      const example = ['jsx', 'tsx', 'vue', 'md'].map((ending) => `scripts/guides/${name}/examples/${control.id}.${ending}`).find((path) => existsSync(new URL(path, root)));
      const ending = example?.split('.').at(-1);
      const own = example && (ending === 'md' ? read(example).trim() : `\`\`\`${ending}\n${read(example).trim()}\n\`\`\``);
      write(`controls/${control.id}.md`, packageGuide(control, elements, values, language, version, own));
      // All but the control itself, which is not always the first: the page of RadioButton starts with its group.
      const itself = `win-${control.name.replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase()}`;
      const items = control.tags.filter((tag) => tag !== (control.tags.includes(itself) ? itself : control.tags[0])).map((tag) => `\`${language.element(tag)}\``);
      rows.push(`| [${control.name}](controls/${control.id}.md) | ${control.summary.replace(/\|/g, '/')} | ${items.join(', ')} |`);
    }
  }

  const fill = (text) =>
    text
      .replaceAll('{{version}}', version)
      .replaceAll('{{controls}}', () => `| Control | For | With it |\n| --- | --- | --- |\n${rows.join('\n')}`)
      .replaceAll('{{icons}}', icons)
      .replaceAll('{{tokens}}', () => tokens(version).replace(/^#[^\n]*\n\n[^\n]*\n\n/, ''));
  // A topic of a package goes before the same one for all.
  for (const folder of ['all', name]) {
    const from = new URL(`scripts/guides/${folder}/`, root);
    if (!existsSync(from)) continue;
    for (const file of readdirSync(from).filter((f) => f.endsWith('.md'))) write(file, fill(read(`scripts/guides/${folder}/${file}`)));
  }
  console.log(`@winonweb/${name}: guides to ${rows.length} controls, and ${readdirSync(out).filter((f) => f.endsWith('.md')).join(', ')}`);
}
