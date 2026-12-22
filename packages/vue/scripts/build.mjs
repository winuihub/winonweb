#!/usr/bin/env node
/** Build the Vue package: a component for every control, from the components' manifest. */
import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { byEntry, comment, readControls } from '../../../scripts/lib/controls.mjs';

const dist = new URL('../dist/', import.meta.url);
const object = (pairs) => (pairs.length ? `{ ${pairs.map(([k, v]) => `${k}: ${v}`).join(', ')} }` : '{}');
const VUE = { boolean: 'Boolean', number: 'Number', other: 'null' };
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
    `import '@winonweb/components/${entry}.js';
import { control } from './control.js';

${list
  .map(
    (c) => `export const ${c.name} = /* @__PURE__ */ control(
  '${c.tag}',
  '${c.name}',
  ${object(c.props.map((p) => [p.name, VUE[p.type]]))},
  ${object(c.events.map((e) => [e.camel, `'${e.name}'`]))},
  ${object(Object.entries(c.models).map(([key, names]) => [key, `[${names.map((n) => `'${n}'`).join(', ')}]`]))},
);`,
  )
  .join('\n')}
`,
  );

  const types = unique(list.flatMap((c) => [c.element, ...c.events.flatMap((e) => e.types)]));
  const props = (c) => {
    const lines = c.events.map((e) => `${comment(e.text, '  ')}\n  ${e.handler}?: (event: ControlEvent<${e.type}, ${c.element}>) => void;`);
    for (const [key, [property]] of Object.entries(c.models)) {
      const type = `${c.element}['${property}']`;
      if (key === 'modelValue') lines.push(`${comment(`For \`v-model\`: \`${property}\`.`, '  ')}\n  modelValue?: ${type};`);
      lines.push(`  'onUpdate:${key}'?: (value: ${type}) => void;`);
    }
    return `export interface ${c.name}Events {${lines.length ? `\n${lines.join('\n')}\n` : ''}}
export type ${c.name}Props = ControlProps<
  ${c.element},
  ${c.props.map((p) => `'${p.name}'`).join(' | ') || 'never'},
  ${c.name}Events
>;
${comment(c.summary)}
export declare const ${c.name}: Control<${c.element}, ${c.name}Props, ${c.slots.map((s) => `'${s}'`).join(' | ') || 'never'}>;`;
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
console.log(`built ${controls.length} Vue components in ${files.length} files`);
