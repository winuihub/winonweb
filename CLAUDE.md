# WinOnWeb

WinUI 3 (and some Windows Community Toolkit) controls for the web, matched to the running
controls pixel for pixel. Tokens are in `packages/tokens`, Lit web components in
`packages/components`, and a site showing every control in `gallery`. `packages/react` and
`packages/vue` are generated from the components.

The name is WinOnWeb, the prefix is `win-`, and the npm scope is `@winonweb`. "WinUI" is Microsoft's:
use it to say what a control is compared with, never as a name of ours.

**Adding or changing a control? Read [docs/new-control.md](docs/new-control.md) first.** It has
the steps, the list of places to register a control, WinUI's layout and color rules, and the
testing pitfalls. What to build next, and the known gaps, are in [todo.md](todo.md).

**Releasing or deploying? Read [docs/releasing.md](docs/releasing.md) first.** A release is done only
when all four have the new version: npm, the CDN, the gallery and the GitHub release.

## Commands

From the root:

```sh
npm run build                # tokens first, then components and gallery
npm run check:controls       # is every control in the exports, demo, gallery, manifest and README?
npm run check:bundle         # does an app's production build keep every control? (build first)
npm run check:a11y           # axe on every gallery page, with its popups open, in 3 themes (build first)
npm run check:packages       # is what goes to npm complete: files, licenses, versions? (build first)
npm run check:guides         # does the code in the packages' guides for coding agents compile? (build first)
npm run check:skills         # are the plugins for coding agents complete, and for this version?
npm run set-version 0.1.0-beta.2 # one version for all packages, and for what they need of each other
npm run typecheck -w @winonweb/components
npm run typecheck -w @winonweb/gallery # also: react, vue (build first)
npm test -w @winonweb/tokens
```

From `packages/components`:

```sh
npx vitest run                                  # Chromium, Firefox and WebKit, about a minute
npx vitest run test/split-button.test.ts        # one file
WIN_BROWSERS=chromium npx vitest run            # one browser
```

GitHub runs all of this on every push to main and on pull requests (`.github/workflows/test.yml`).

The tests of `packages/react` and `packages/vue` run the same way, on what `npm run build` made.

Dev servers are in `.claude/launch.json`: `gallery` (5175), `components-demo` (5174) and
`tokens-site` (4173). The gallery and the demo run the components' source, so no build is needed.

## Rules

- **WinUI is the source of truth.** Take values from its template or a capture, never from memory
  or by eye. They are in the reference store, `../../ref/winui3` (outside the repo, with its own
  README). Save any new value you find there.
- **Keep the gallery up to date in the same change.** A new control gets a page. A new property,
  slot or behavior worth seeing gets an example. The API tables come from the JSDoc comments
  through `custom-elements.json`, so rebuild the components after changing those.
- **Use the tokens** (`--win-*`), not literal colors. Every color needs light, dark and
  `forced-colors`.
- **Keep the stack**: Lit 3 with `static properties` and `declare`, no decorators, no CSS
  preprocessor, no new runtime dependencies.
- Use logical CSS sides (`inline-start`), so that right to left works.
- Write non-ASCII characters as escapes: `\uE8FD` in TypeScript, `&#xE8FD;` in HTML. Icon glyphs
  are invisible in diffs.
- Do not write React or Vue code for one control. Change `scripts/lib/controls.mjs`, which both packages
  are made from, or `src/control.js` in them, which every control shares.
- `plugins/` is what coding agents get. A change of a skill raises its plugin's version. The guides to the controls, there
  and in `packages/*/guides`, are written by scripts: see [docs/releasing.md](docs/releasing.md#the-plugins-for-coding-agents).
- Do not edit `dist/` or `custom-elements.json` by hand, nor `packages/tokens/src/winui/snapshot.mjs`
  (it comes from `npm run sync:winui`).
- Put temporary scripts and screenshots outside the repo.
- A change that users notice goes in `CHANGELOG.md`, under the version that is not released yet.
- Commit, push and publish only when asked. `0.1.0-beta.1` is on npm since December 22, 2026.
- Report what was not checked (a real screen reader, for example) instead of implying that it was.
