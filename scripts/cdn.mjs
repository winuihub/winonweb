/**
 * cdn/dist: the site https://cdn.winuihub.com. Each version of @winonweb/components on npm has a folder,
 * with the files of its dist/cdn: winonweb/0.1.0-beta.1/winonweb.js. They come from the published package,
 * so a version's folder never changes. npm's tags (beta, latest) are folders too, which do change.
 *
 *   npm run cdn:build             # from npm
 *   npm run cdn:build -- --local  # and the version built here, to try it. `cdn:deploy` refuses that one.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const NAME = '@winonweb/components';
const FILES = ['winonweb.js', 'winonweb.css', 'winonweb-icons.woff2', 'LICENSE', 'THIRD-PARTY-NOTICES.md'];
const root = fileURLToPath(new URL('../', import.meta.url));
const dist = `${root}cdn/dist`;

const local = process.argv.includes('--local');
if (process.argv.includes('--check')) {
  if (!existsSync(`${dist}/index.html`)) throw new Error('No cdn/dist: run `npm run cdn:build` first');
  if (existsSync(`${root}cdn/local-build`)) throw new Error('cdn/dist has a version that is not on npm: run `npm run cdn:build` first');
  process.exit();
}
rmSync(`${root}cdn/local-build`, { force: true });
rmSync(dist, { recursive: true, force: true });
mkdirSync(`${dist}/winonweb`, { recursive: true });

const ask = async () => {
  const response = await fetch(`https://registry.npmjs.org/${NAME.replace('/', '%2f')}`);
  if (!response.ok && response.status !== 404) throw new Error(`npm answered ${response.status}`);
  return response.ok ? response.json() : { versions: {}, 'dist-tags': {} };
};
let published = await ask();

// On GitHub, the version that was just released. npm takes some minutes to show a new one, and some more to
// have its file.
const released = process.env.RELEASE_TAG?.replace(/^v/, '');
const ready = async () => {
  const file = published.versions[released]?.dist.tarball;
  return !!file && (await fetch(file, { method: 'HEAD' })).ok;
};
for (let i = 0; released && !(await ready()); i++) {
  if (i === 30) throw new Error(`npm does not have ${released} after 15 minutes: run this again later`);
  await new Promise((done) => setTimeout(done, 30_000));
  published = await ask();
}

const versions = [];
for (const [version, { dist: file, stub }] of Object.entries(published.versions)) {
  if (stub) continue; // 0.0.0-stage: npm's own, from before the first release
  const response = await fetch(file.tarball);
  if (!response.ok) throw new Error(`${version}: npm lists it, but answered ${response.status} for its file. Run this again in some minutes`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const [algorithm, hash] = file.integrity.split('-', 2);
  if (createHash(algorithm).update(bytes).digest('base64') !== hash) throw new Error(`${version}: not the file that npm describes`);
  const folder = `${dist}/winonweb/${version}`;
  mkdirSync(folder);
  // tar reads "C:" as another computer, so it gets the archive as input and works in the folder.
  execFileSync('tar', ['-xzf', '-', '--strip-components=3', 'package/dist/cdn'], { input: bytes, cwd: folder });
  versions.push(version);
}

const tags = { ...published['dist-tags'] };
if (local) {
  writeFileSync(`${root}cdn/local-build`, '');
  const { version } = JSON.parse(readFileSync(`${root}packages/components/package.json`, 'utf8'));
  cpSync(`${root}packages/components/dist/cdn`, `${dist}/winonweb/${version}`, { recursive: true });
  if (!versions.includes(version)) versions.push(version);
  tags.beta = version;
}

for (const version of versions) {
  const found = readdirSync(`${dist}/winonweb/${version}`);
  const missing = FILES.filter((f) => !found.includes(f));
  if (missing.length) throw new Error(`${version}: without ${missing.join(', ')}`);
}
for (const [tag, version] of Object.entries(tags)) {
  if (existsSync(`${dist}/winonweb/${version}`)) cpSync(`${dist}/winonweb/${version}`, `${dist}/winonweb/${tag}`, { recursive: true });
}

// A version's folder is kept for a year. A tag's may change, so it is asked for again after ten minutes.
// A rule for each version, and none for all of `0.*`: that would also keep the "not found" of a version that is
// not online yet for a year. Cloudflare reads 100 rules, so beyond 90 versions the oldest go without.
writeFileSync(
  `${dist}/_headers`,
  [
    ['/*', 'Access-Control-Allow-Origin: *', 'Cross-Origin-Resource-Policy: cross-origin', 'X-Content-Type-Options: nosniff'],
    ...versions.slice(-90).map((v) => [`/winonweb/${v}/*`, 'Cache-Control: public, max-age=31536000, immutable']),
    ...Object.keys(tags).map((tag) => [`/winonweb/${tag}/*`, 'Cache-Control: public, max-age=600']),
  ]
    .map(([path, ...headers]) => [path, ...headers.map((h) => `  ${h}`)].join('\n'))
    .join('\n') + '\n',
);

const newest = versions.at(-1);
const example = (version) => `&lt;link rel="stylesheet" href="https://cdn.winuihub.com/winonweb/${version}/winonweb.css"&gt;
&lt;script type="module" src="https://cdn.winuihub.com/winonweb/${version}/winonweb.js"&gt;&lt;/script&gt;`;
writeFileSync(
  `${dist}/index.html`,
  `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>WinOnWeb files</title>
<style>
  :root { color-scheme: light dark; }
  body { max-width: 44rem; margin: 3rem auto; padding: 0 1rem; font: 1rem/1.5 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; }
  pre { overflow: auto; padding: 1rem; border: 1px solid color-mix(in srgb, currentColor 20%, transparent); border-radius: 4px; }
</style>
<h1>WinOnWeb files</h1>
<p><a href="https://winuihub.com/winonweb/">WinOnWeb</a> is controls for the web that look and behave as WinUI 3's do. These files are for pages without a build.</p>
${newest ? `<pre>${example(newest)}</pre>\n<p>Versions: ${[...versions].reverse().join(', ')}.</p>` : '<p>Nothing is released yet.</p>'}
</html>
`,
);

console.log(`cdn/dist: ${versions.length ? versions.join(', ') : 'no versions on npm yet'}${Object.entries(tags).map(([t, v]) => `; ${t} is ${v}`).join('')}${local ? '\nWith the version built here, only to try it.' : ''}`);
