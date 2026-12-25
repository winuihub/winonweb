#!/usr/bin/env node
/**
 * Does the code in the packages' guides compile? Agents copy it, and nothing else would notice a wrong name.
 * Build first, then: `npm run check:guides`.
 *
 *   react       every block goes through TypeScript, with the types of the package
 *   vue         every block goes through Vue's compiler, and its names are compared with the controls
 *   components  the names in HTML are compared with the controls
 *
 * Also: the guides are for the version of the packages, and their links lead somewhere.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readControls } from './lib/controls.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const problems = [];
const controls = readControls();
const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Every guide of a package, with its blocks of code. */
function guides(name) {
  const folder = join(root, 'packages', name, 'guides');
  if (!existsSync(folder)) throw new Error(`packages/${name}/guides does not exist: run \`npm run build\` first`);
  return readdirSync(folder, { recursive: true })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const text = readFileSync(join(folder, file), 'utf8');
      return { file, path: join(folder, file), text, blocks: [...text.matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)].map(([, language, code]) => ({ language, code })) };
    });
}

const { version } = JSON.parse(readFileSync(join(root, 'packages/components/package.json'), 'utf8'));
const all = Object.fromEntries(['components', 'react', 'vue'].map((name) => [name, guides(name)]));
for (const [name, list] of Object.entries(all)) {
  for (const { file, path, text } of list) {
    const where = `${name}/guides/${file}`;
    if (!text.includes(version)) problems.push(`${where}: not for ${version}`);
    if (/\{\{\w+\}\}|: undefined|\[object/.test(text.replace(/```[\s\S]*?```/g, ''))) problems.push(`${where}: something was not filled in`);
    for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)#]+)[^)]*\)/g)) if (!existsSync(join(dirname(path), link))) problems.push(`${where}: ${link} does not exist`);
  }
}

// --- React ---------------------------------------------------------------------------------

{
  // Inside the package, so that it finds the same React and types as the package's own tests.
  const folder = join(root, 'packages/react/node_modules/.guides');
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  const names = new Map();
  for (const { file, blocks } of all.react) {
    blocks.forEach(({ language, code }, i) => {
      if (!['tsx', 'jsx'].includes(language)) return;
      const module = `${file.replace(/\W+/g, '_')}_${i}.tsx`;
      names.set(module, `react/guides/${file}`);
      // Markup alone: with what it uses. `Controller` and `control` are React Hook Form's, which is not installed.
      const used = controls.map((c) => c.name).filter((c) => new RegExp(`<${c}\\b`).test(code));
      const alone = `import { ${used.join(', ')} } from '@winonweb/react';\ndeclare const Controller: (props: { name: string; control: unknown; render: (_: { field: any }) => unknown }) => any, control: unknown;\nexport const example = (\n<>\n${code}</>\n);\n`;
      writeFileSync(join(folder, module), /^import /m.test(code) ? code : alone);
    });
  }
  writeFileSync(
    join(folder, 'tsconfig.json'),
    JSON.stringify({ extends: '../../tsconfig.json', compilerOptions: { noEmit: true, skipLibCheck: true, noImplicitAny: true }, include: ['*.tsx', 'router.d.ts'] }),
  );
  writeFileSync(join(folder, 'router.d.ts'), "declare module 'react-router';\n"); // It is not installed here.
  const tsc = join(dirname(createRequire(join(root, 'packages/react/package.json')).resolve('typescript/package.json')), 'bin/tsc');
  const { stdout, stderr } = spawnSync(process.execPath, [tsc, '-p', folder], { encoding: 'utf8' });
  for (const line of `${stdout}${stderr}`.split('\n').filter((l) => /error/.test(l))) {
    const module = [...names.keys()].find((m) => line.includes(m));
    problems.push(`${names.get(module) ?? 'react'}: ${line.trim()}`);
  }
  if (names.size < 50) problems.push(`react: only ${names.size} blocks of code were found`);
  rmSync(folder, { recursive: true, force: true });
}

// --- Vue -----------------------------------------------------------------------------------

{
  const require = createRequire(join(root, 'packages/vue/package.json'));
  const { compileScript, compileTemplate, parse } = require('vue/compiler-sfc');
  const byName = new Map(controls.map((c) => [c.name, c]));
  const ANY = /^(id|class|style|title|hidden|tabindex|role|lang|dir|slot|disabled|name|required|label|for|key|ref|is|aria-[\w-]+|data-[\w-]+)$/;
  let count = 0;
  for (const { file, blocks } of all.vue) {
    for (const { language, code } of blocks.filter((b) => b.language === 'vue')) {
      count++;
      const where = `vue/guides/${file}`;
      const source = /<template>|<script/.test(code) ? code : `<template>\n${code}</template>`;
      const { descriptor, errors } = parse(source, { filename: `${file}.vue` });
      for (const e of errors) problems.push(`${where}: ${e.message}`);
      if (errors.length) continue;
      try {
        if (descriptor.scriptSetup || descriptor.script) compileScript(descriptor, { id: 'x' });
      } catch (e) {
        problems.push(`${where}: ${e.message.split('\n')[0]}`);
      }
      const imported = new Set([...source.matchAll(/import \{([^}]+)\} from '@winonweb\/vue'/g)].flatMap((m) => m[1].split(',').map((n) => n.trim().replace(/^type /, ''))));
      if (!descriptor.template) continue;
      const compiled = compileTemplate({ source: descriptor.template.content, filename: file, id: 'x' });
      for (const e of compiled.errors) problems.push(`${where}: ${e.message ?? e}`);

      /** Names that Vue would pass on as attributes, which do nothing. */
      const walk = (node, parent) => {
        const c = byName.get(node.tag);
        if (/^[A-Z]/.test(node.tag ?? '') && !c && !/^(RouterView|RouterLink|Shell)$/.test(node.tag)) problems.push(`${where}: there is no ${node.tag}`);
        if (c && imported.size && !imported.has(c.name)) problems.push(`${where}: ${c.name} is not imported`);
        for (const p of node.props ?? []) {
          const argument = p.arg?.content;
          if (node.tag === 'template') {
            if (parent && p.name === 'slot' && argument && !parent.slots.includes(argument)) problems.push(`${where}: ${parent.name} has no slot ${argument}`);
            continue;
          }
          if (!c) continue;
          const props = c.props.map((x) => kebab(x.name));
          if (p.type === 6 || p.name === 'bind') {
            const key = p.type === 6 ? p.name : argument;
            if (key && !ANY.test(key) && !props.includes(kebab(key))) problems.push(`${where}: ${c.name} has no property ${key}`);
          } else if (p.name === 'on') {
            const events = c.events.map((e) => kebab(e.camel));
            if (!events.includes(argument) && !/^(click|focus|blur|key\w+|pointer\w+)$/.test(argument)) problems.push(`${where}: ${c.name} has no event ${argument}`);
          } else if (p.name === 'model' && !c.models[argument ? argument.replace(/-(\w)/g, (_, x) => x.toUpperCase()) : 'modelValue']) {
            problems.push(`${where}: ${c.name} has no v-model${argument ? `:${argument}` : ''}`);
          }
        }
        for (const child of node.children ?? []) if (typeof child === 'object') walk(child, c ?? (node.tag === 'template' ? parent : null));
      };
      walk(descriptor.template.ast, null);
    }
  }
  if (count < 47) problems.push(`vue: only ${count} blocks of code were found`);
}

// --- HTML ----------------------------------------------------------------------------------

{
  const { modules } = JSON.parse(readFileSync(join(root, 'packages/components/custom-elements.json'), 'utf8'));
  const elements = new Map(modules.flatMap((m) => m.declarations ?? []).filter((d) => d.tagName).map((d) => [d.tagName, d]));
  const events = new Set(controls.flatMap((c) => c.events.map((e) => e.name)));
  const ANY = /^(id|class|style|title|hidden|tabindex|role|lang|dir|slot|disabled|name|required|label|form|aria-[\w-]+|data-[\w-]+|[[(#*:@].*|formControl\w*|winControl)$/;
  for (const { file, blocks } of all.components) {
    for (const { code } of blocks) {
      for (const [, tag, rest] of code.matchAll(/<(win-[\w-]+)((?:\s+[^\s"'>=/]+(?:="[^"]*")?)*)/g)) {
        const d = elements.get(tag);
        if (!d) problems.push(`components/guides/${file}: there is no <${tag}>`);
        const own = new Set([...(d?.attributes ?? []).map((a) => a.name), ...(d?.members ?? []).map((m) => m.attribute)]);
        for (const [, name] of rest.matchAll(/\s([^\s"'>=/]+)(?:="[^"]*")?/g)) if (d && !ANY.test(name) && !own.has(name)) problems.push(`components/guides/${file}: <${tag}> has no attribute ${name}`);
      }
      for (const [, name] of code.matchAll(/addEventListener\('([\w-]+)'/g))
        if (!events.has(name) && !/^(click|submit|keydown|hashchange|DOMContentLoaded)$/.test(name)) problems.push(`components/guides/${file}: no control has an event ${name}`);
    }
  }
}

console.log(problems.length ? problems.join('\n') : `the guides are complete, for ${version}: ${Object.entries(all).map(([name, list]) => `${name} ${list.length}`).join(', ')}`);
process.exitCode = problems.length ? 1 : 0;
