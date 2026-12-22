# WinOnWeb

Controls for the web that look and behave as WinUI 3's do, in any browser, on any platform and with
any framework.

**[See every control in the gallery](https://winuihub.com/winonweb/)**, with live examples, code and API.

Not affiliated with Microsoft. WinUI, Windows and Fluent are Microsoft's names, used here to say what
the controls are compared with.

Values come straight from WinUI's own resources (`generic.xaml` in the Windows App SDK)
and are checked pixel-for-pixel against the WinUI Gallery, not eyeballed from screenshots.

| Package | Status | What |
|---|---|---|
| [`@winonweb/tokens`](packages/tokens) | 0.1, usable | CSS custom properties, base styles, typed JS, DTCG JSON, accent palettes |
| [`@winonweb/components`](packages/components) | 0.1, thirty-nine controls | Button, HyperlinkButton, ToggleButton, CheckBox, RadioButton, ToggleSwitch, TextBox, PasswordBox, NumberBox, AutoSuggestBox, ComboBox, CalendarView, CalendarDatePicker, DatePicker, TimePicker, RatingControl, Slider, ProgressBar, ProgressRing, ToolTip, InfoBadge, InfoBar, ContentDialog, MenuFlyout, CommandBar, DropDownButton, SplitButton, ToggleSplitButton, Flyout, TeachingTip, Expander, NavigationView, TabView, SelectorBar, BreadcrumbBar, ListView, and the Community Toolkit's Segmented, SettingsCard and SettingsExpander as standard web components (Lit) |
| [`@winonweb/react`](packages/react) | 0.1 | The controls as typed React components: `<Button>`, `<ListView>` |
| [`@winonweb/vue`](packages/vue) | 0.1 | The controls as typed Vue components, with `v-model` and slots |
| [`gallery`](gallery) | [online](https://winuihub.com/winonweb/) | Every control with live examples, options, code and API, like the WinUI Gallery; built with the components |
| [`site`](site) | dev only | Showcase of the tokens, styled only with them |

## Quick start

The first beta is on npm. Names and APIs may still change.

```sh
npm install @winonweb/react@beta @winonweb/tokens@beta        # or @winonweb/vue@beta
npm install @winonweb/components@beta @winonweb/tokens@beta   # web components, for everything else
```

An app imports the tokens once, and then the controls it uses:

```jsx
import '@winonweb/tokens/index.css';
import { Button, ListView } from '@winonweb/react'; // or '@winonweb/vue'

<Button appearance="accent">Save</Button>
```

In plain HTML, Angular, Svelte and the rest they are elements:

```html
<script type="module">
  import '@winonweb/tokens/index.css';
  import '@winonweb/components/button.js'; // or all of them: '@winonweb/components'
</script>
<win-button appearance="accent">Save</win-button>
```

Without a build, one script and one stylesheet have everything:

```html
<link rel="stylesheet" href="https://cdn.winuihub.com/winonweb/beta/winonweb.css" />
<script type="module" src="https://cdn.winuihub.com/winonweb/beta/winonweb.js"></script>
```

A build has only the controls that the app imports. Button alone is 9 kB gzipped with Lit, and all
controls are 104 kB.

The theme follows the system. `<html data-win-theme="dark">` sets it.

See [packages/tokens/README.md](packages/tokens/README.md) for usage, theming and accent
colors.

## Working on it

```sh
npm install
npm run build      # tokens first: the gallery uses their CSS
npm run gallery    # every control at http://localhost:5175 (the components' source, reloads on change)
npm run dev        # tokens at http://localhost:4173/site/ (rebuilds tokens and reloads on change)
npm test           # all workspaces
```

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

## Fidelity checks

`site/proof.html` lays out Button and TextBox samples in plain HTML the way the Gallery
shows them, in both themes. `site/components-proof.html` lays out the built web
components the same way, one cell per Gallery screenshot. Captured in Edge at a real 2x
device scale factor (`--force-device-scale-factor=2`; emulated scaling rounds the Gallery's
half-pixel offsets) and compared with 2x Gallery captures:

- Fills and all four border edges of standard and accent buttons, in light and dark.
- Rest and focused TextBox edges and fills.
- Control height (32px) and text position.
- HyperlinkButton, ToggleButton, RadioButton, TextBox, PasswordBox, NumberBox, ComboBox,
  Slider, ProgressBar and ProgressRing: boxes, rings, tracks, ticks, spin buttons and
  indicators on the same pixels, and every probed label, header and placeholder within
  half a pixel. What remains is 0.01% to 2.1% of pixels, all of it text anti-aliasing:
  Chromium draws text with subpixel (colour) anti-aliasing, WinUI with grayscale.
- ProgressRing's spin: three Gallery frames, each solved for its time in the 2 s loop,
  fit WinUI's motion within 1.7 degrees. The proof page freezes the ring at those times
  and diffs them at 0.4% to 0.7%.
- InfoBar, ContentDialog and ToolTip: InfoBar fills match exactly in every severity and
  theme, and its row and stacked layouts land on the Gallery's sizes (422 by 50; 113 and
  157 tall stacked). The dialog is 320 by 221 like the Gallery's, with a pixel-identical
  column profile and the same button widths (84.5, 90.5, 79). The tooltip's text and box
  are as wide as the Gallery's to the device pixel: text widths that size a container
  round up to the device pixel, as WinUI's do.
- MenuFlyout: the Options menu, the cascading menu and its sub-menu, light and dark, are
  103 by 129, 116 by 86 and 167.5 by 126 like the Gallery's. Fills, separator, focus
  ring, check and chevron are on the same pixels, and every text row is on the
  Gallery's. What remains is 0.8% to 1.5% of pixels, all of it text anti-aliasing.
- DropDownButton: the 'Email' and icon samples are 77.5 by 32 and 64 by 33 like the
  Gallery's, with the fill and the Lottie chevron (drawn from WinUI's own path) on the
  same pixels; its menu opens 98 by 126, 4 below and left-aligned. What remains is 1.9%
  to 2.1% of pixels for the buttons and 1.0% to 1.2% for the menu, all of it text and
  glyph anti-aliasing.
- SplitButton: the swatch and 'Choose color' samples are 71 by 32 and 127.5 by 29 like
  the Gallery's. The swatch sample is a pixel match (0.00% dark, 0.07% light); the text
  sample differs by 1.0% with its menu open and 3.1% at rest, all of it text
  anti-aliasing.
- ToggleSplitButton, with every state of SplitButton and DropDownButton: compared with the
  running controls in 7 scenes, light and dark: each half hovered and pressed, a touch or key
  press, an open menu, disabled, focus, eight kinds of content, and right to left. Every button
  and chevron is on the same device pixel, and 250 sampled colors are within 1 level. What remains
  is text anti-aliasing.
- Flyout: the 'Empty cart' sample is 366 by 97 like the Gallery's, 4 above its button and
  centred on it. Its shadow (calibrated here) and its border match within 2 levels. What
  remains is 0.3% to 0.5% of pixels, all of it text anti-aliasing.
- TeachingTip: the Gallery's three samples (icon, buttons, hero image) are 224 by 64, 247 by
  108 and 320 by 310.5 like the Gallery's, with the border, shadow and tail on the same
  pixels. What remains is 0.3% to 0.7% of pixels, all of it text anti-aliasing. WinUI's
  acrylic noise is not reproduced, so the light-dismiss fill is 2 levels off.
- Expander: the Gallery's string and content alignment samples are 228.5 and 500 wide, 48
  tall collapsed and 100 and 96 expanded like the Gallery's, opening down or up. What
  remains is 0.5% to 0.9% of pixels, all of it text and chevron anti-aliasing. Hover,
  press, focus and high contrast come from the template; the Gallery's were not captured.
- NavigationView: thirteen Gallery states (open and closed panes on the left, the bar on top,
  footer items, children in place and in flyouts, the More menu, a pane title) have every
  item, icon, indicator, fill, border and label on the Gallery's pixels. What remains there
  is text anti-aliasing and the acrylic's noise. The minimal pane, hover, press, separators
  and the motion come from the template and source.
- TabView: compared with the running control in 26 scenes, light and dark: the three tab
  widths, hover, press, disabled, focus, close buttons, overflow, header and footer, and
  strips from 300 to 800 wide. Boxes, the selected tab's curves, lines, icons and text rows
  are on the same device pixel; 0.1% to 0.6% of pixels differ. Besides text anti-aliasing
  that comes from slips of WinUI that are not copied: a full strip runs 2 DIP over its edge,
  and the selected tab's feet are cut off when a title's width is not a whole device pixel.
- SelectorBar: compared with the running control in 14 scenes, light and dark: hover, press,
  disabled, focus, icons only, text only, right to left, and bars that scroll. Boxes, the
  line under the selected item, icons, text rows and focus rings are on the same device
  pixel, and the 306 sampled colors are equal. One difference is left: in a bar that can
  scroll, WinUI's focus ring is 2 DIP shorter at the top and the bottom. A bar that is too
  narrow always scrolls here, where WinUI cuts it off unless it has a MaxWidth.
- AutoSuggestBox: compared with the running control in 19 scenes, light and dark: the box with
  and without a search button, hover, press, disabled, focus, the suggestions below and above
  it, hovered, pressed and selected rows, a list that scrolls, and right to left. Boxes,
  buttons, rows, icons, the accent line and the border and shadow of the list are on the same
  device pixel, and the colors outside the list are equal. Inside it they are up to 4 levels
  apart, since WinUI's acrylic lets some of the page through. What else remains is text
  anti-aliasing, and one difference: right to left, WinUI puts Latin text at the left of the
  box, and `<input>` at the right.
- InfoBadge: compared with the running control in 6 scenes, light and dark: the dot, numbers from 0
  to 1234567 and the icons in each severity, right to left, and in the left, compact and top panes
  of a NavigationView. Every badge is on the same device pixel, and the colors are equal. What
  remains is text anti-aliasing, and one choice: WinUI makes an icon from a `FontIconSource` so
  large that it touches the badge's edge, and its own icon styles correct that. Here every icon
  has the corrected size.
- BreadcrumbBar: compared with the running control in 12 scenes, light and dark: hover, press,
  disabled and focus, 14 widths from 420 down to 16, four font sizes, right to left, and the menu
  of steps that do not fit. The same steps are in view at every width, boxes are on the same
  device pixel, the text colors are equal, and the menu's fills are within 3 levels. What remains
  is text anti-aliasing, text of 28 that a browser measures up to 1 narrower, and text of 12 and
  20 that is half a pixel higher. As in WinUI, the last step does nothing when it is clicked, but does with the keyboard.
- ListView: compared with the running control in 14 scenes, light and dark: the selection modes
  with and without check boxes, hover, press, disabled, focus, texts of one and more lines, a
  header and a footer, scrolling, right to left, and groups whose header stays at the top and is
  pushed out by the next. Every box is on the same device pixel, and 96 sampled colors are within
  1 level. What remains is text anti-aliasing, and text that is one device pixel higher at 2x in
  items with their own layout, in headers and in footers. Some behavior is not copied: WinUI's
  arrow keys also stop at group headers, its ranges and Ctrl+A include disabled items, and it
  does not fade an item that is disabled from the start.
- CommandBar: compared with the running control in 26 scenes, light and dark: the three label
  positions, minimal and hidden bars, open with its menu (with and without icons, checks and
  shortcuts), hover, press, checked, disabled and focus in the bar and in the menu, content,
  right to left, nine widths of dynamic overflow and an overflow order. Every box is where the
  dump has it, the same commands move into the menu at each width, and the pixels differ only in
  text anti-aliasing and at the toggle's rounded corners. Not copied: WinUI's tooltips ("See
  more", and a command's shortcut), the hysteresis with which it brings commands back as the bar
  grows, and a bar that opens upwards when there is no room below (here only its menu goes
  above). High contrast follows the template and was not compared with a capture.
- Segmented: compared with the Windows Community Toolkit's own control (8.2) in 22 scenes, light
  and dark: the three styles with icons, labels and both, hover, press, disabled, focus, a
  shared width, multiple selection, hidden items, right to left, and too little room. Boxes,
  fills, borders, the line under the selected item and focus rings are on the same device
  pixel, and the sampled colors are equal. What remains is anti-aliasing, of up to a quarter of
  a pixel in text and icons and at rounded corners. Some behavior of the toolkit is not copied:
  its arrow keys do not mirror from right to left and get stuck at a disabled item, it cuts off
  what does not fit (here it scrolls), and it keeps only one of several items that are selected
  in markup.
- SettingsCard and SettingsExpander: compared with the Windows Community Toolkit's own
  controls (8.2) in 27 scenes, light and dark: contents, alignments, both wrapping widths,
  hover, press, disabled, focus, items, header and footer. Every box, border, icon and text
  row is on the same device pixel; what remains is 0.1% to 0.9% of pixels (1.5% in the one
  with the most text), all of it text anti-aliasing. Two things differ: a button too narrow
  for its text wraps it where WinUI cuts it off, and a wrapped check box label has lines 20
  apart, not 18.6.

CheckBox and ToggleSwitch were compared the same way and match within one color level,
which is rounding in translucent blends. Their check and dash glyphs match exactly.

Details and open differences are in `ref/winui3/gallery/measurements.md`. The only visible
one: in dark, the Gallery draws ProgressBar's error state in the light theme's red. We
follow WinUI's XAML instead. These findings shaped the components:

- WinUI's focus visual is two strokes that do not overlap. The 1px inner stroke is
  translucent and blends with what is under it: 253 over a 249 light menu, 13 over a
  43 dark dialog. Two stacked shadows had put it over the 2px outer stroke instead (187
  and 76, a grey line in every focus ring). `--win-focus-ring` is now only the inner
  stroke, and the outer one is an outline 1px out.

- TextBox draws typed text in Segoe UI Variable Small, half a pixel above a TextBlock,
  and its placeholder in Segoe UI Variable Text. `win-text-box` does the same.
- WinUI's text boxes grow by 32 on focus where they have no width, for the delete button, and
  move what is beside them, so that a click there can miss. Ours keep their width on purpose.
- A rounded `halfStrokeFill()` layer is not clipped to a circle in Chromium, so round
  shapes use `halfStrokeFillEllipse()`.
- A WinUI TextBlock line is 1.330078 em (Segoe UI's hhea metrics) and its height rounds
  up to a device pixel; DirectWrite then draws the text one device pixel lower than
  Chromium. InfoBar and ContentDialog text uses that line height, rounds the same heights
  in script and shifts by half a pixel, so their text rows land on the Gallery's.
- WinUI picks Segoe UI Variable's optical size from the size in points (12px is opsz
  9, between the Small and Text instances). Browsers map it from CSS px, Chromium
  ignores variations on system font names, and Firefox draws all three named instances
  alike. So `tokens.css` declares document-level `local()` aliases, one per optical
  role, with the optical size fixed by the `@font-face` `font-variation-settings`
  descriptor (`--win-font-family-small`, `-caption`, `-text`, `-display`). In Edge the
  Small, Text and Display aliases render exactly like the system names; 12px caption
  text now matches the Gallery, and Firefox gets WinUI's optical sizes too.
- The title styles name the Display font, but a control that only sets a font size gets the
  optical size from its points: NavigationView's 28px header is opsz 21, not Display's 36,
  and 1 to 2 DIP wider for it.
- WinUI masks passwords with a 6px dot every 8.6px. Browsers mask with their own, smaller
  character, so `win-password-box` registers a 716-byte font (one glyph, limited by
  `unicode-range` to the two mask characters) that draws WinUI's dot in every engine,
  while the field stays a native password input. Dot centres match within 0.04px.

## Roadmap

What is done so far. What comes next, and the known gaps, are in [todo.md](todo.md).

1. **Tokens.** Done: color, type, geometry, elevation, materials, motion, spacing, control
   metrics, accent palettes, high contrast, DTCG export.
   The flyout shadow is calibrated on the Gallery.
2. **Core controls.** Done: Button (standard, accent, subtle), HyperlinkButton,
   ToggleButton, CheckBox, RadioButton (with group keyboard navigation), ToggleSwitch,
   TextBox, PasswordBox (WinUI's reveal rules), NumberBox (spin buttons inline or in a
   popup, expressions, WinUI's commit, clamp and wrap rules), AutoSuggestBox (suggestions from
   data or markup, below the box or above it where they run in reverse; arrow keys that try a
   suggestion and lead back to the typed text; a search button), ComboBox (drop-down in the
   top layer via the Popover API), DatePicker and TimePicker (WinUI's looping columns over the
   button, in the order and the clock of the page's language; wheel, drag, keys and Accept or
   Dismiss), CalendarView (month, year and decade views, one date or several, blackout days, a
   range), CalendarDatePicker (a box that opens one), RatingControl (stars with fractions, a placeholder rating and a caption; WinUI's
   clearing and keys), Slider (ticks, vertical), ProgressBar (determinate,
   indeterminate, paused, error) and ProgressRing (both Lottie visuals redrawn in SVG).
3. **Status and dialogs.** Done: ToolTip (WinUI's delays, offsets and placement flip, in
   the top layer), InfoBar (four severities, WinUI's row-or-stacked layout, cancelable
   close), InfoBadge (a dot, a number or an icon, in five severities; also in the items of a
   NavigationView) and ContentDialog (native modal `<dialog>`, star-sized command buttons, a
   promise of the result, WinUI's focus, Escape and Enter rules).
4. **Menus.** Done: MenuFlyout (items, toggle and radio items, accelerators, cascading
   sub-menus, WinUI's narrow or touch padding by input device, 400 ms hover delay,
   keyboard navigation, light dismiss, button or context-menu anchors).
   DropDownButton (the chevron's press motion, menu placement,
   aria-haspopup and aria-expanded). SplitButton (per-half hover and press, F4 and
   Alt+Down) and ToggleSplitButton (its primary half turns something on or off). Flyout (any content, WinUI's placements, slide
   and fade, focus moved in and returned, Escape and light dismiss). TeachingTip (WinUI's
   placements and fallback order, tail, hero content, light dismiss, cancelable close).
   CommandBar (labels under, beside or without the icons; compact, minimal and hidden; a "..."
   menu of secondary commands with checks, icons and shortcuts; commands that move into it when
   they do not fit, in WinUI's order; toggle buttons; content at the start; WinUI's arrow keys,
   Escape and light dismiss).
5. **Layout and navigation.** Done: Expander (opens down or up, WinUI's slide and turning
   chevron, controls in the header, content alignment). NavigationView (left, compact,
   minimal and top panes, picked by width; nested items in place or in flyouts; the top
   bar's More menu; a footer list and a settings item; the sliding selection indicator;
   WinUI's back, close and menu button motion; arrow keys across both lists). TabView
   (equal, content-sized and compact tabs; close and add buttons; scroll buttons when the
   tabs overflow; dragging or Alt+Shift+arrow to reorder; tabs that keep their width while
   the mouse closes them; Ctrl+Tab and Ctrl+F4 where the browser passes them on).
   SelectorBar (items with an icon, a label or both; WinUI's growing line under the selected
   one; arrow keys that select, or only move focus with Ctrl; scrolls when it is too narrow).
   BreadcrumbBar (steps as links or buttons; those that do not fit go into a menu, the nearest
   first; one stop for Tab and arrow keys between the steps).
6. **Collections.** Done: ListView (no, single, multiple or extended selection; check boxes that
   slide in; ranges with Shift; items that can be pressed; groups with headers that stay in
   view; a header and a footer; WinUI's keys, Page Up and Page Down among them).
7. **Windows Community Toolkit.** Done: SettingsCard (icon, header, description and any
   control; wraps by its own width; clickable as a whole; compact toggle switches; names
   its control after the header), SettingsExpander (a card that opens to a list of them,
   with an items header and footer) and Segmented (its standard, pivot and button styles; one
   or more items selected; equal widths; arrow keys that move focus, Space or Enter to select).

## Credits

Token values are derived from Microsoft WinUI's theme resources
([microsoft-ui-xaml](https://github.com/microsoft/microsoft-ui-xaml), MIT). Segmented,
SettingsCard and SettingsExpander follow the templates of the
[Windows Community Toolkit](https://github.com/CommunityToolkit/Windows) (MIT, .NET Foundation
and Contributors). Microsoft's fonts are not bundled: Segoe UI Variable is used where the OS has it, and the stacks fall back to
each platform's UI font. Where Segoe Fluent Icons is missing, icons have the shapes of
[Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons) (MIT, Microsoft).

## License

[MIT](LICENSE). The licenses of the work above, and of Lit, are in the notices of the
[tokens](packages/tokens/THIRD-PARTY-NOTICES.md) and the
[components](packages/components/THIRD-PARTY-NOTICES.md).
