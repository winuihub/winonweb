#!/usr/bin/env node
/** Build the React package: a component for every control, from the components' manifest. */
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { byEntry, comment, readControls } from '../../../scripts/lib/controls.mjs';

const dist = new URL('../dist/', import.meta.url);
const quote = (names) => names.map((n) => `'${n}'`).join(', ');
const unique = (names) => [...new Set(names)].sort();

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
const write = (name, text) => writeFileSync(new URL(name, dist), text);
for (const file of ['control.js', 'control.d.ts']) copyFileSync(new URL(`../src/${file}`, import.meta.url), new URL(file, dist));

const controls = readControls();
const files = byEntry(controls);
for (const [entry, list] of files) {
  write(
    `${entry}.js`,
    `'use client';
import '@winonweb/components/${entry}.js';
import { control } from './control.js';

${list
  .map(
    (c) => `export const ${c.name} = /* @__PURE__ */ control('${c.tag}', '${c.name}', [${quote(c.props.map((p) => p.name))}], {${c.events
      .map((e) => ` ${e.handler}: '${e.name}'`)
      .join(',')}${c.events.length ? ' ' : ''}});`,
  )
  .join('\n')}
`,
  );

  const types = unique(list.flatMap((c) => [c.element, ...c.events.flatMap((e) => e.types)]));
  const props = (c) => {
    const events = c.events.map((e) => `${comment(e.text, '  ')}\n  ${e.handler}?: (event: ControlEvent<${e.type}, ${c.element}>) => void;`);
    return `export interface ${c.name}Events {${events.length ? `\n${events.join('\n')}\n` : ''}}
export type ${c.name}Props = ControlProps<
  ${c.element},
  ${c.props.map((p) => `'${p.name}'`).join(' | ') || 'never'},
  ${c.name}Events
>;
${comment(c.summary)}
export declare const ${c.name}: Control<${c.element}, ${c.name}Props>;`;
  };
  const helpers = ['Control', ...(list.some((c) => c.events.length) ? ['ControlEvent'] : []), 'ControlProps'];
  write(
    `${entry}.d.ts`,
    `import type { ${types.join(', ')} } from '@winonweb/components';
import type { ${helpers.join(', ')} } from './control.js';

${list.map(props).join('\n\n')}
`,
  );
}

const all = files.map(([entry]) => `export * from './${entry}.js';`).join('\n');
write('index.js', `${all}\n`);
write('index.d.ts', `${all}\nexport type { Control, ControlEvent, ControlProps } from './control.js';\nexport type * from '@winonweb/components';\n`);
console.log(`built ${controls.length} React components in ${files.length} files`);
