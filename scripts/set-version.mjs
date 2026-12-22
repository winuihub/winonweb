#!/usr/bin/env node
/**
 * Gives the packages a new version, all the same one: `npm run set-version 0.1.0-beta.2`.
 * They depend on each other's exact version: a range such as `*` does not match betas.
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const version = process.argv[2];
if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(version ?? '')) {
  console.error('Which version? For example: npm run set-version 0.1.0-beta.2');
  process.exit(1);
}

const root = new URL('../', import.meta.url);
for (const folder of ['packages/tokens', 'packages/components', 'packages/react', 'packages/vue', 'gallery']) {
  const file = new URL(`${folder}/package.json`, root);
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  if (!pkg.private) pkg.version = version;
  for (const name of Object.keys(pkg.dependencies ?? {})) {
    if (name.startsWith('@winonweb/')) pkg.dependencies[name] = version;
  }
  writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
}
execSync('npm install --package-lock-only --ignore-scripts', { cwd: root, stdio: 'inherit' });
console.log(`${version}. Now add it to CHANGELOG.md.`);
