import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { readControls } from '../../scripts/lib/controls.mjs';
import type { Api, ApiEntry } from '../src/api-types.ts';

/** The parts of custom-elements.json that the API pages use. */
interface Named {
  name?: string;
  description?: string;
  type?: { text: string };
  default?: string;
}
interface Member extends Named {
  kind: 'field' | 'method';
  name: string;
  privacy?: string;
  static?: boolean;
  readonly?: boolean;
  attribute?: string;
  parameters?: Array<Named & { name: string; optional?: boolean }>;
  return?: { type?: { text: string } };
}
interface Declaration {
  tagName?: string;
  summary?: string;
  members?: Member[];
  attributes?: Array<Named & { name: string; fieldName?: string }>;
  events?: Named[];
  slots?: Named[];
  cssParts?: Named[];
  cssStates?: Named[];
  cssProperties?: Named[];
}

const ID = 'virtual:api';

/**
 * `virtual:api`: what the API pages show, taken from the components' manifest. Names of union
 * types are replaced by their values, which the manifest does not have.
 */
export function apiPlugin(components: string): Plugin {
  const manifest = join(components, 'custom-elements.json');
  return {
    name: 'gallery-api',
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return undefined;
      this.addWatchFile(manifest);
      return `export default ${JSON.stringify(readApi(manifest, join(components, 'src')))}`;
    },
  };
}

function readApi(manifest: string, src: string): Record<string, Api> {
  const unions = readUnions(src);
  const { modules } = JSON.parse(readFileSync(manifest, 'utf8')) as { modules: Array<{ declarations?: Declaration[] }> };
  const api: Record<string, Api> = {};
  const names = new Map(readControls().map((c) => [c.tag, c.name]));
  for (const d of modules.flatMap((m) => m.declarations ?? []))
    if (d.tagName) api[d.tagName] = { ...describe(d, unions), component: names.get(d.tagName)! };
  return api;
}

/** `type Name = 'a' | 'b'` declarations. */
function readUnions(src: string): Map<string, string> {
  const unions = new Map<string, string>();
  for (const file of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.ts')) continue;
    const text = readFileSync(join(src, file), 'utf8');
    for (const [, name, body] of text.matchAll(/^export type (\w+) =\s*((?:\|?\s*'[^']*'\s*)+);/gm))
      unions.set(name, body.replace(/^\s*\|/, '').replace(/\s+/g, ' ').trim());
  }
  return unions;
}

function describe(d: Declaration, unions: Map<string, string>): Omit<Api, 'component'> {
  const type = (text = ''): string => {
    const own = text.replace(/ \| undefined$/, '');
    return unions.get(own) ?? own;
  };
  const members = (d.members ?? []).filter(
    (m) => !m.static && (m.privacy ?? 'public') === 'public' && !m.name.startsWith('_') && !m.name.startsWith('#'),
  );
  const attributes = new Map((d.attributes ?? []).map((a) => [a.fieldName ?? a.name, a]));

  const properties: ApiEntry[] = [...attributes].map(([name, a]) => ({
    name,
    attribute: a.name,
    type: type(a.type?.text),
    default: a.default === 'undefined' ? undefined : a.default,
    text: a.description ?? '',
  }));
  for (const m of members)
    if (m.kind === 'field' && m.description && !attributes.has(m.name))
      properties.push({ name: m.name, type: type(m.type?.text), readonly: m.readonly, text: m.description });

  const methods: ApiEntry[] = members
    .filter((m) => m.kind === 'method' && m.description)
    .map((m) => ({
      name: `${m.name}(${(m.parameters ?? []).map((p) => p.name + (p.optional ? '?' : '')).join(', ')})`,
      type: m.return?.type?.text ?? '',
      text: m.description ?? '',
    }));

  const plain = (list: Named[] = []): ApiEntry[] =>
    list.filter((e) => e.name !== undefined).map((e) => ({ name: e.name!, text: e.description ?? '' }));
  /** The brushes have WinUI's key for a description (see the components' sort-manifest.mjs). */
  const key = (p: Named) => /^WinUI (\w+)$/.exec(p.description ?? '')?.[1];
  const custom = d.cssProperties ?? [];
  return {
    summary: d.summary ?? '',
    properties,
    methods,
    // What an event carries. A plain one needs no type.
    events: plain(d.events).map((e, i) => {
      const { text } = d.events!.filter((x) => x.name !== undefined)[i].type ?? {};
      return text?.includes('<') ? { ...e, type: text } : e;
    }),
    slots: plain(d.slots),
    parts: plain(d.cssParts),
    states: plain(d.cssStates),
    sizes: plain(custom.filter((p) => !key(p))),
    brushes: custom.filter(key).map((p) => ({ css: p.name!, winui: key(p)!, value: p.default ?? '' })),
  };
}
