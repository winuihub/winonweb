#!/usr/bin/env node
/**
 * Are the packages ready for npm? Looks at what `npm pack` would put in each. Build first, then:
 * `npm run check:packages`.
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const problems = [];
const { version } = JSON.parse(read('packages/tokens/package.json'));

if (!read('CHANGELOG.md').includes(`\n## ${version}`)) problems.push(`CHANGELOG.md: nothing about ${version}`);

/** The files that a package.json names, in `exports` and the fields beside it. */
const named = (value) => (typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(named));

for (const name of ['tokens', 'components', 'react', 'vue']) {
  const problem = (text) => problems.push(`@winonweb/${name}: ${text}`);
  const pkg = JSON.parse(read(`packages/${name}/package.json`));
  const packed = JSON.parse(execSync('npm pack --dry-run --json', { cwd: new URL(`packages/${name}/`, root), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  const [{ files, size, unpackedSize }] = Array.isArray(packed) ? packed : Object.values(packed);
  const has = new Set(files.map((f) => f.path));

  if (pkg.version !== version) problem(`version ${pkg.version}, and tokens has ${version}`);
  for (const [dep, range] of Object.entries(pkg.dependencies ?? {})) {
    if (dep.startsWith('@winonweb/') && range !== version) problem(`needs ${dep} ${range}, not exactly ${version}`);
  }
  if (read(`packages/${name}/LICENSE`) !== read('LICENSE')) problem('its LICENSE is not the one of the repo');
  if (!pkg.repository?.directory) problem('no repository');
  if (pkg.publishConfig?.access !== 'public') problem('publishConfig.access is not public, which a scoped package needs');

  const needed = ['LICENSE', 'README.md', ...(pkg.files ?? []).filter((f) => /\.\w+$/.test(f))];
  for (const path of named([pkg.exports, pkg.main, pkg.types, pkg.unpkg, pkg.jsdelivr]).map((p) => p.replace(/^\.\//, ''))) {
    const [before, after] = path.split('*');
    if (after === undefined) needed.push(path);
    else if (![...has].some((f) => f.startsWith(before) && f.endsWith(after))) problem(`nothing for ${path}`);
  }
  // What a coding agent reads, for the version that is installed.
  if (name !== 'tokens') {
    needed.push(...['README', 'app-shell', 'forms', 'data', 'styling', 'testing', 'controls/button'].map((f) => `guides/${f}.md`));
    if (has.has('guides/README.md') && !read(`packages/${name}/guides/README.md`).includes(version)) problem(`its guides are not for ${version}`);
  }
  for (const path of new Set(needed)) if (!has.has(path)) problem(`${path} is not in the package`);
  for (const path of has) if (/^(src|test|scripts)\//.test(path)) problem(`${path} should not be in the package`);
  // Written out, this type has a field that differs between versions of TypeScript, and an app's build fails.
  for (const path of has) {
    if (path.endsWith('.d.ts') && /static shadowRootOptions: \{/.test(read(`packages/${name}/${path}`))) problem(`${path}: declare shadowRootOptions as ShadowRootInit in the source`);
  }
  console.log(`@winonweb/${name} ${pkg.version}: ${files.length} files, ${(size / 1000).toFixed(0)} kB packed, ${(unpackedSize / 1000).toFixed(0)} kB unpacked`);
}

console.log(problems.length ? problems.join('\n') : 'all ready to pack');
process.exitCode = problems.length ? 1 : 0;
