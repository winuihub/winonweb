# @winonweb/tokens

**WinUI 3's design tokens as CSS variables.** The colors, type, spacing, corners, shadows and motion of Windows 11
apps, for your own CSS and components.

Looking for ready-made controls? They are in [`@winonweb/react`](https://www.npmjs.com/package/@winonweb/react),
[`@winonweb/vue`](https://www.npmjs.com/package/@winonweb/vue) and
[`@winonweb/components`](https://www.npmjs.com/package/@winonweb/components), and they need this package for their
looks. [See them in the gallery](https://winuihub.com/winonweb/)

- **Plain CSS.** Works with any framework, or none.
- **Light, dark and high contrast** in one stylesheet, following the system.
- **Any accent color**, with its lighter and darker steps.
- **WinUI's names and values.** `AccentFillColorDefault` becomes `--win-accent-fill-color-default`, and the values
  come from WinUI's own resources.
- **Typed JavaScript and design-token JSON** (DTCG) too, for CSS-in-JS and tools such as Style Dictionary.

> **Beta.** Names may still change before 0.1.0. [Report a problem](https://github.com/winuihub/winonweb/issues)

## Install

```sh
npm install @winonweb/tokens
```

```css
@import '@winonweb/tokens/index.css';   /* tokens + base styles */
/* or tokens only, no element styles: */
@import '@winonweb/tokens/tokens.css';
```

```css
.card {
  font: var(--win-type-body);
  color: var(--win-text-fill-color-primary);
  background: var(--win-card-background-fill-color-default) padding-box;
  border: 1px solid var(--win-card-stroke-color-default);
  border-radius: var(--win-corner-radius-overlay);
  box-shadow: var(--win-elevation-card);
}
```

### React, Vue, Angular

Import the CSS once at the app entry. Tokens are global custom properties, so they reach
every component, including inside shadow DOM.

```js
// React (main.jsx) / Vue (main.ts)
import '@winonweb/tokens/index.css';
```

```jsonc
// Angular (angular.json -> build.options.styles)
"styles": ["node_modules/@winonweb/tokens/dist/css/index.css", "src/styles.css"]
```

For CSS-in-JS, use the typed references:

```ts
import { cssVars } from '@winonweb/tokens';
const style = { background: cssVars.accentFillColorDefault }; // 'var(--win-accent-fill-color-default)'
```

## Theming

| Want | Do |
|---|---|
| Follow the OS | Nothing; `:root` declares `color-scheme: light dark` |
| Force a theme | `<html data-win-theme="dark">` |
| Scope a theme (like WinUI `RequestedTheme`) | `<aside data-win-theme="light">` on any element |
| High contrast | Automatic under `forced-colors: active` |
| Reduced motion | Automatic: durations become `0ms` |

An element with `data-win-theme` has its own set of the color tokens. Your own value for one on `:root` does not
reach into it: set it there too.

### Let people choose

A settings page with light, dark and "use system setting", remembered for the next visit:

```js
import { applyTheme, savedTheme, actualTheme, onThemeChange } from '@winonweb/tokens/theme';

select.value = savedTheme();                    // 'light', 'dark' or 'system'
select.onchange = () => applyTheme(select.value);

actualTheme();                                  // 'light' or 'dark', as it is now
const stop = onThemeChange((theme) => { /* redraw a chart */ });
```

So that the wrong theme does not flash while the page loads, put this in its `<head>`:

```html
<script>
  try {
    const theme = localStorage.getItem('win-theme');
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.winTheme = theme;
  } catch {}
</script>
```

A page from a server can write the same script with `themeScript()`. In Next.js, in `app/layout.tsx`:
`<script dangerouslySetInnerHTML={{ __html: themeScript() }} />`, with `suppressHydrationWarning` on `<html>`.
In Nuxt: `useHead({ script: [{ innerHTML: themeScript() }] })`.

### Accent color

```js
import { applyAccent, clearAccent, systemAccentColor } from '@winonweb/tokens/accent';

applyAccent('#e81123');                        // whole page
applyAccent('#107c10', { target: panel });     // one subtree
applyAccent(systemAccentColor() ?? '#0078d4'); // the OS accent, where the browser exposes it
clearAccent();
```

`applyAccent` sets the seven `--win-accent-*` steps (`light-3` to `dark-3` around `base`).
Accent fills, accent text and focus colors derive from them. If you set those variables
yourself on an element other than `:root`, also add `data-win-scope` to it so the derived
tokens recompute there. `applyAccent` does that for you.

### Page transitions

```js
import { pageTransition } from '@winonweb/tokens/motion';

// The old page leaves, the new one is put in its place, and that comes in.
pageTransition(main, () => showPage('settings'));
pageTransition(main, () => showPage('song', 42), { transition: 'drill-in' });
pageTransition(main, () => showPage('songs'), { transition: 'drill-in', back: true });
```

`main` is the element that a page is in, and it stays the same. The second argument puts the new page in it. It may
return a promise, and nothing shows until it is settled. The transitions are WinUI's:

| `transition` | WinUI | For |
|---|---|---|
| `entrance` (default) | `EntranceNavigationTransitionInfo` | another page of the app |
| `drill-in` | `DrillInNavigationTransitionInfo` | from a list to one of its items |
| `from-right`, `from-left` | `SlideNavigationTransitionInfo` | the page beside it, as with tabs |
| `from-bottom` | `SlideNavigationTransitionInfo` | a page over the others |
| `none` | `SuppressNavigationTransitionInfo` | at once |

- Going back plays the same transition the other way, with `back: true`.
- A `NavigationView` says which one fits: `detail.transition` of its `selectionchanged` event.
- In React, `pageTransition(ref.current, () => flushSync(() => setPage(next)))`, with `flushSync` of `react-dom`. In
  Vue, `pageTransition(main.value, () => { page.value = next; return nextTick(); })`.
- The page moves up to 200px. Give what it is in `overflow: clip`, if that does not scroll or clip already.
- For people who ask their system for less motion, the page changes at once.

One thing differs: a WinUI app shows both pages at once in `drill-in`, for the 100 ms that the old one takes to fade.
Here the new one starts after them.

## Token groups

| Group | Examples |
|---|---|
| `color/text`, `fill`, `stroke`, `background`, `status` | `--win-text-fill-color-secondary`, `--win-control-fill-color-default`, `--win-card-stroke-color-default` |
| `color/accent` | `--win-accent-base`, `--win-accent-light-1` ... `--win-accent-dark-3` |
| `color/elevation-border`, `color/shadow` | `--win-control-elevation-border-color-bottom` |
| `material` | `--win-mica-background-fill-color`, `--win-acrylic-background-fill-color-default` (+ `-fallback`), `--win-acrylic-backdrop-filter` |
| `font` | `--win-type-body`, `--win-type-title`, `--win-font-family-text`, `--win-font-size-subtitle` |
| `shape` | `--win-corner-radius-control` (4px), `--win-corner-radius-overlay` (8px), `--win-focus-ring` |
| `elevation` | `--win-elevation-card`, `-tooltip`, `-flyout`, `-dialog` |
| `motion` | `--win-duration-fast` (167ms), `--win-easing-fast-out-slow-in` |
| `space` | `--win-space-4` ... `--win-space-56` (4px grid) |
| `control` | `--win-control-min-height`, `--win-button-padding`, `--win-flyout-max-width` |

Font families follow WinUI's optical sizes. WinUI draws Segoe UI Variable at an optical
size equal to the font size in points (12px = opsz 9, 14px = 10.5), which browsers can't
reach through the system font names. So `tokens.css` also declares four `@font-face`
aliases of the local font, each with its optical size fixed: `--win-font-family-small`
(opsz 8, TextBox text), `-caption` (9, 12px text), `-text` (10.5, body) and `-display`
(36, 20px and up). Keep `tokens.css` in the document, not only in a shadow root:
`@font-face` is ignored inside shadow roots. Off Windows the aliases are skipped and
the stacks fall back to Segoe UI, Selawik and the system UI font.

The full list is in `dist/js/tokens.d.ts`, and in `dist/json` with the light and dark values and WinUI's names.

Base styles (`base.css`, in `@layer win.base`) add type classes (`.win-body` ...
`.win-display`), surfaces (`.win-mica`, `.win-layer`, `.win-card`, `.win-acrylic`,
`.win-smoke`), borders, link and selection colors, and the focus visual.

[The gallery](https://winuihub.com/winonweb/#/color) shows every token in light and dark. Find one by its CSS or its
WinUI name, and copy it for CSS or for XAML.

### Borders

WinUI's controls have a border with another color on one edge, from a gradient brush. No CSS color can be that, so
each of these brushes is a class:

| Class | WinUI | For |
|---|---|---|
| `.win-control-elevation-border` | `ControlElevationBorderBrush` | a raised control |
| `.win-accent-control-elevation-border` | `AccentControlElevationBorderBrush` | something with an accent fill |
| `.win-text-control-elevation-border` | `TextControlElevationBorderBrush`, and `...FocusedBrush` with the focus in it | a text field |
| `.win-circle-elevation-border` | `CircleElevationBorderBrush` | something round |

They set the border and where the fill ends. The fill, as `background-color`, and the corners are yours.

## Outputs

| Path | What |
|---|---|
| `tokens.css` / `base.css` / `index.css` | The stylesheets (`@layer win.tokens`, `win.base`) |
| `.` (`dist/js/tokens.mjs`) | `cssVars`, `cssNames`, resolved `light` / `dark` values, `winui` keys, `meta` |
| `./accent` | `accentPalette`, `applyAccent`, `clearAccent`, `systemAccentColor`, `DEFAULT_ACCENT` |
| `./motion` | `pageTransition` |
| `./theme` | `applyTheme`, `savedTheme`, `actualTheme`, `onThemeChange`, `themeScript`, `THEME_KEY` |
| `./tokens.light.json`, `./tokens.dark.json` | W3C DTCG format, with aliases and the CSS variable and WinUI key under `$extensions` |

## Browser support

Current Chrome, Edge, Firefox and Safari. `light-dark()` needs Chrome 123, Firefox 120
and Safari 17.5; older engines get the same values through an `@supports` fallback.
Acrylic needs `backdrop-filter` and otherwise shows WinUI's own solid fallback color.

### Icons

`--win-font-family-icons` is [Segoe Fluent Icons](https://learn.microsoft.com/windows/apps/design/style/segoe-fluent-icons-font), WinUI's icon font, which only Windows has.
After it comes WinOnWeb Icons, a 9 kB file beside the stylesheet, which browsers load only where Segoe's
fonts are missing. It has about 80 of the icons at the same code points, with the shapes of Microsoft's
[Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons) (MIT).
[The list](https://github.com/winuihub/winonweb/blob/main/packages/tokens/scripts/make-icon-font.py). Use SVG for any other icon.

A server of your own has to send the file with `Access-Control-Allow-Origin` to pages on other domains.

## Building controls with the tokens

Things the Gallery measurements showed, which are easy to get wrong:

- **Use `box-sizing: border-box`.** `--win-control-min-height` (32px) includes border and
  padding, as WinUI's `MinHeight` does. The padding tokens assume this: their bottom is
  1px less than WinUI's because CSS lays text in a 20px line box where WinUI uses the
  text's natural 19px. With it, a button matches WinUI's height and text position exactly.
- **Background sizing.** Most controls draw their fill inside the border
  (`background-clip: padding-box`, WinUI `InnerBorderEdge`), so the translucent border
  shows the page behind. Accent buttons, hyperlink buttons, radio buttons and toggle
  switches use `OuterBorderEdge`: the fill runs under the border (`border-box`).
- **Elevation edges.** Raised controls have a 1px bottom edge that differs from the other
  three sides: `--win-control-elevation-border-color{,-top,-bottom}`, and the same for
  `accent-control-` and `text-control-` (which adds `-focused-bottom`, a 2px accent line).
  [The classes](#borders) put them together.
- **Focus.** WinUI's focus visual is two strokes that do not overlap. Draw the 2px outer
  one as `outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
  outline-offset: var(--win-focus-stroke-width-inner)` and the 1px inner one as
  `box-shadow: var(--win-focus-ring)`, or add the `.win-focus-ring` class. The inner
  stroke is translucent and blends with what is under it, as WinUI's does. The outline
  is what shows in forced-colors mode.

## License

MIT. Not affiliated with Microsoft. [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) has the licenses of WinUI and
Fluent UI System Icons.
