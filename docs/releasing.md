# Releasing

The four packages have one version. What the numbers mean is in [todo.md](../todo.md#versioning).

A release goes to four places, in this order:

1. **npm**: `@winonweb/tokens`, `components`, `react` and `vue`. A version with a hyphen (`0.1.0-beta.1`)
   gets the tag `beta`, others get `latest`. Until there is a stable version, `latest` moves to the new beta
   too, because npm's pages and a plain `npm install` follow it.
2. **cdn.winuihub.com**: files for pages without a build, one folder for each version on npm. The folders are
   made from the published packages, so a version's files never change.
3. **GitHub**: a tag and a release, `v0.1.0-beta.1`, with the changelog's text.
4. **winuihub.com/winonweb/**: the gallery, as the release has it.

## Before every release

```sh
npm run set-version 0.1.0-beta.6   # then CHANGELOG.md, and the exact version in packages/components/README.md
npm ci
npm run build
npm run skills:build                # the guides of the plugin winui-prototype, for this version
npm run check:controls
npm run check:bundle
npm run check:packages
npm run check:guides
npm run check:skills
npm run check:a11y
node scripts/publish.mjs           # shows what would be published, and publishes nothing
```

The tests have to pass on GitHub for the commit that is released. Try the packed files in the apps of the
reference store too (`tools/framework_apps`), and in a plain React and Vue app: that is where missing files
and wrong types show.

The plugin's prototypes load the version from the CDN, so push that commit only when the release follows at once.

## The plugins for coding agents

`plugins/winui-prototype` has two skills: `prototype` tries an idea in one HTML file, and `build-native` makes a WinUI app
of it. `plugins/winonweb` has `build-app`, for real web apps with the packages. This repository is their marketplace, for
Claude Code and Copilot (`.claude-plugin/`) and for Codex (`.agents/plugins/`): what is on `main` is what people install.

- The guides in `references/controls`, `references/controls.md` and `elements.json` are written by `npm run skills:build`,
  from `custom-elements.json` and the gallery's pages. Where WinUI has another name, and the description of a property
  does not say so, it goes in `scripts/lib/winui-names.mjs`. Look it up first (`winapp find-api members <type>`).
- The rest is written by hand. When a release has new controls, add them to the table in `prototype/SKILL.md` and take them
  out of its line "Not in WinOnWeb yet": only then does the version on the CDN have them.
- `build-app` has no names of controls in it. It reads the guides in the installed package, `node_modules/@winonweb/*/guides`,
  so they fit the version that the app has. `npm run build` writes them, from `custom-elements.json`, the gallery's pages and
  what is written by hand in `scripts/guides`: the topics, and examples for controls that need state. `npm run check:guides`
  compiles all their code. A new control gets its guide by itself.
- Both have the same `scripts/check.mjs`: change one, and copy it over the other.
- After any change, raise the plugin's own version in both `plugin.json` files, also when only the guides are new for a
  release. Without that, nobody who has the plugin gets it, and no check notices.

## A release by hand

This is the way until releases from GitHub are set up. After the checks above:

```sh
npm login
node scripts/publish.mjs --yes
npm run cdn:build
npm run cdn:deploy                 # asks to sign in to Cloudflare, if this computer is not
npm run gallery:deploy
```

`publish.mjs` skips what npm has already. If it stops halfway, run it again. npm takes some minutes to show a
version that it accepted. A new package has only the version `0.0.0-stage` until then, which is npm's own.
Wait for all four before `cdn:build`.

Then make the GitHub release.

## Later releases, from GitHub

`.github/workflows/release.yml` does it when a GitHub release is published: it runs all tests, waits for an
approval, publishes to npm, and updates the CDN and the gallery. It does nothing until it is set up, once:

1. GitHub, Settings, Environments: `npm`, with yourself as a required reviewer, and `cloudflare`. Both only
   for tags that start with `v`, and `cloudflare` for the branch `main` too, for a run by hand. (Done.)
2. In the environment `cloudflare`, the secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. The token needs
   Workers Scripts: Edit for the account, and Workers Routes: Edit for the zone winuihub.com. To try it: Actions,
   Release, Run workflow. That makes the CDN again from what is on npm and, if you tick it, puts the gallery of
   `main` online. (Done.)
3. npm, for each of the four packages, Settings, Trusted publisher: GitHub Actions, `winuihub`, `winonweb`,
   `release.yml`, the environment `npm`, and both `npm publish` and `npm dist-tag` ticked under the allowed
   actions. npm drops a setup that is not used within two days, so do this just before a release.
4. GitHub, Settings, Variables: `RELEASES` = `on`.

No npm token is stored anywhere.

## The gallery

`gallery/wrangler.jsonc` describes the Worker `winonweb-gallery`, files only, for `winuihub.com/winonweb/`. The
rest of winuihub.com is another Worker, in the site's own repository. Without this one's routes, that site's copy
of the gallery shows. To try the build as Cloudflare serves it: `npm run gallery:site`, and open
`http://localhost:8788/winonweb/`.

## The CDN

`cdn/wrangler.jsonc` describes the Cloudflare Worker `winuihub-cdn`. It has files only, and no script.

| Address | Kept by browsers |
| --- | --- |
| `/winonweb/0.1.0-beta.1/winonweb.js` | a year: it never changes |
| `/winonweb/beta/`, `/winonweb/latest/` | ten minutes: they follow npm's tags |

To try it here with the version that was just built: `npm run cdn:build -- --local`, then `npm run cdn:dev`.
Run `npm run cdn:build` again before `cdn:deploy`, so that only published versions go online.
