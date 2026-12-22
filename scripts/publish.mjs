#!/usr/bin/env node
/**
 * Publishes the four packages to npm, in the order in which they need each other. Build first, then:
 *
 *   node scripts/publish.mjs         # shows what would happen
 *   node scripts/publish.mjs --yes   # publishes
 *
 * A version with a hyphen (0.1.0-beta.1) gets the tag `beta`, others get `latest`. A package that npm
 * has in this version already is skipped, so a run that stopped halfway can be repeated.
 *
 * Until there is a stable version, `latest` moves to the new beta too: npm's pages and a plain
 * `npm install` follow `latest`.
 * docs/releasing.md has the steps around it.
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const yes = process.argv.includes('--yes');
const packages = ['tokens', 'components', 'react', 'vue'].map((folder) => {
  const cwd = new URL(`packages/${folder}/`, root);
  return { cwd, ...JSON.parse(readFileSync(new URL('package.json', cwd), 'utf8')) };
});

const { version } = packages[0];
const other = packages.find((p) => p.version !== version);
if (other) throw new Error(`${other.name} is ${other.version}, and ${packages[0].name} is ${version}`);

// On GitHub, the release's tag says which version is meant.
const releaseTag = process.env.RELEASE_TAG;
if (releaseTag && releaseTag !== `v${version}`) throw new Error(`The release is ${releaseTag}, and the packages are ${version}`);

const tag = version.includes('-') ? 'beta' : 'latest';
const behind = []; // the packages whose `latest` is an older beta
for (const { name, cwd } of packages) {
  const response = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2f')}`);
  if (!response.ok && response.status !== 404) throw new Error(`npm answered ${response.status} for ${name}`);
  const npm = response.ok ? await response.json() : {};
  const latest = npm['dist-tags']?.latest;
  if (tag === 'beta' && latest?.includes('-') && latest !== version) behind.push(name);
  if (npm.versions?.[version]) {
    console.log(`${name} ${version}: on npm already`);
    continue;
  }
  if (yes) execSync(`npm publish --access public --tag ${tag}`, { cwd, stdio: 'inherit' });
  console.log(`${name} ${version}: ${yes ? 'published' : 'would be published'} with the tag ${tag}`);
}
for (const name of behind) {
  const command = `npm dist-tag add ${name}@${version} latest`;
  // Trusted publishing, which GitHub uses, can publish but not move a tag.
  const move = yes && !process.env.GITHUB_ACTIONS;
  if (move) execSync(command, { cwd: root, stdio: 'inherit' });
  console.log(move ? `${name}: latest is ${version}` : `${yes ? 'Still to do by hand' : 'Then'}: ${command}`);
}
if (!yes) console.log('Nothing was published. Add --yes to do it.');
