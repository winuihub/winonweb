/**
 * Sort the modules of custom-elements.json by path: the analyzer's order changes from build to build.
 * And drop the event "name" that it makes of `new CustomEvent(name)` in a helper.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../custom-elements.json', import.meta.url);
const manifest = JSON.parse(readFileSync(file, 'utf8'));
manifest.modules.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
for (const module of manifest.modules)
  for (const d of module.declarations ?? []) if (d.events) d.events = d.events.filter((e) => e.name !== 'name');
writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
