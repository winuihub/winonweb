# Working on WinOnWeb

Bug reports are the most useful help now: [open an issue](https://github.com/winuihub/winonweb/issues) with the
control, the browser and what WinUI does instead. A screenshot of both says the most.

```sh
npm install
npm run build      # tokens first: the gallery uses their CSS
npm run gallery    # every control at http://localhost:5175 (the components' source, reloads on change)
npm run dev        # tokens at http://localhost:4173/site/ (rebuilds tokens and reloads on change)
npm test           # all workspaces
```

- Adding or changing a control: [docs/new-control.md](docs/new-control.md)
- What comes next, and the known gaps: [todo.md](todo.md)
- Releasing: [docs/releasing.md](docs/releasing.md)
- Trying it with a screen reader: [docs/screen-reader.md](docs/screen-reader.md)

## Why this stack

- **Tokens are plain CSS custom properties.** They inherit through shadow DOM and every
  framework understands them. There is no preprocessor: `light-dark()`,
  `color-scheme`, `@layer`, `color-mix()` and `forced-colors` cover theming in the browser.
  The build is a zero-dependency Node script.
- **Controls are web components** (Lit, TypeScript), so there is one of each for every framework.
  Form controls use `ElementInternals`, so they work with `<form>`, validation and labels. A Custom
  Elements Manifest describes them to editors and framework tooling.
- **The React and Vue packages are made from that manifest**: XAML's names, typed properties and
  events, `v-model`. They are packages of their own, so that nobody installs React without using it.
- **WinUI is the source of truth.** `src/winui/snapshot.mjs` is generated from a pinned
  `generic.xaml` (WinAppSDK WinUI 2.3.9). Updating WinUI is a re-sync plus a reviewed diff.

## The tokens' values

Sources are in `packages/tokens/src/tokens/*.mjs`. WinUI's values come from `src/winui/snapshot.mjs`, which
is generated and committed. To move to a newer WinUI release, extract its `generic.xaml`
with `ref/winui3/tools/extract_winui_resources.py`, then run
`npm run sync:winui -- <extracted folder>` and review the diff.

`node scripts/build.mjs --prefix fx` in `packages/tokens` gives `--fx-*` in place of `--win-*`.

## Repository layout

```
packages/tokens/       token sources (src/tokens), build (scripts), tests
packages/components/   Lit web components
packages/react/        React components, generated from custom-elements.json
packages/vue/          Vue components, the same way
gallery/               the control gallery: pages in src/controls, API tables from custom-elements.json
site/                  showcase (index.html) and a fixed-layout Gallery comparison page (proof.html)
scripts/serve.mjs      zero-dependency dev server with token rebuild and live reload
scripts/lib/           what the React and Vue packages are generated from
cdn/                   https://cdn.winuihub.com, made from the packages on npm
docs/releasing.md      how a version goes to npm, the CDN and GitHub
```

Reference data pulled from WinUI lives outside the repo, in `../../ref/winui3` (next to `sites/`):
the extracted `generic.xaml` resources, Gallery measurements and screenshots, per-control
specs, and the extraction and pixel-sampling tools.
