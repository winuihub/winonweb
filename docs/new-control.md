# Adding a control

"Done" is defined at the top of [todo.md](../todo.md). These are the steps to get there, and what
earlier controls taught. `REF` is the reference store, `../../ref/winui3` from the repo's root.

## Steps

1. **Read WinUI.** The template is in `REF/winappsdk-winui-*/generic.xaml`: layout, states, and the
   `HighContrast` dictionary. The behavior is in the C++ source (`microsoft/microsoft-ui-xaml`,
   `controls/dev/<Control>`). The template lists states that the code may never use, so check
   which state applies when.
2. **Capture the running control.** `REF/tools/capture_app` renders XAML scenes at 2x, light and
   dark, in any visual state, with a `.tsv` of every element's box. Its README explains the scenes.
   Run it on an isolated desktop, and close that session afterwards. Cover: every state, kinds of
   content, focus, disabled, a given width and height, and right to left.
3. **Build it.** Reuse `packages/components/src/base` before writing anything new:
   `WinElement`, `WinFormElement`, `WinButtonBase`, `WinFlyoutBase`, `ExpanderBase`, `SelectorBase`,
   `focusRingStyles`, `strokedRadius`, `LayoutRounding`. Extend a finished control when WinUI does
   (ToggleSplitButton extends SplitButton).
4. **Compare.** Render the same scenes with our component in Edge at a real 2x
   (`--force-device-scale-factor=2`), then compare the boxes and the pixels.
   `REF/tools/compare` has the scripts used for SplitButton as a model. Aim for boxes within a
   quarter of a DIP and colors within 1 or 2 levels. Only text anti-aliasing may differ.
   Explain every other difference, or fix it.
5. **Test** in all three browsers: role and states, mouse, keyboard, events and their order, forms,
   colors per state, sizes, right to left. Look at high contrast too (Playwright's
   `forcedColors: 'active'`).
6. **Register and document** (below), then run all checks and try the gallery page by hand.

## Where a control is registered

`npm run check:controls` checks those marked with *.

- `src/<name>.ts` (defines the element) and `src/<name>/` (class and styles)
- `src/index.ts`*, `vite.config.ts` entries*, `package.json` `exports`* and `sideEffects`*
- `packages/tokens/scripts/make-icon-font.py`*: every icon of the control and of its examples, so that they show
  outside Windows. Add the code and its name in Fluent UI System Icons, and run it.
- `README.md` of the components, in the table of files and elements*
- `test/<name>.test.ts`
- `demo/index.html`*
- `packages/tokens/src/css/base.css`, the rule with `:not(:defined)`: what is closed at first, so that its text does
  not show before the script has run.
- `gallery/src/controls/*.ts`*: a page in alphabetical order with `isNew: true`. Remove `isNew` from
  the previous newest control, so that only the latest has it.
- `src/<name>.ts` registers it behind `isFree('win-x', WinX)`, with the tag written out: the analyzer and
  the checks read it from there. The class file declares it in `HTMLElementTagNameMap`*.
- `custom-elements.json`*: made by the build from the JSDoc tags `@summary`, `@slot`, `@csspart`,
  `@cssstate` and `@fires`. Give an event with a `detail` its type:
  `@fires {CustomEvent<ListViewItemClickDetail>} itemclick - ...`, and export that type.
- `scripts/lib/controls.mjs`*, for React and Vue: the words of a new event name in `EVENTS`, what
  `v-model` binds in `MODELS`, and XAML's name in `NAMES` where it is not the tag's. The components
  themselves are generated.
- `README.md`*: the list and number of controls. The lists in the READMEs of React and Vue, too
- `docs/controls.md`: what it does, and `docs/fidelity.md`: what was compared and what differs
- `todo.md`: remove the control, and add each gap you found
- `REF`: `controls/<Control>` (spec, `gallery.json`, screenshots), `controls/INDEX.md`,
  `controls/captures.tsv`, `gallery/measurements.md`, and the scenes in `tools/capture_app`.
  Correct older specs that the new captures contradict.

## Cleanup

- Stop the dev servers and isolated desktop sessions that you started.
- Leave no temporary files in the repo: look at `git status`.
- If you changed shared code (`src/base`, or a control that others extend), compare those controls
  again and run the whole test suite.

## How WinUI draws

- **Corners.** A surface with a border is half a stroke rounder outside than its CornerRadius: 4.5 for
  4 (`strokedRadius`). A fill without a border of its own, with the border laid over it, keeps 4.
- **Focus ring.** The ring element's inset is FocusVisualMargin plus 3: -3 gives `inset: 0`, -1 gives
  `inset: 2px`. The outer stroke's centre line has a radius of CornerRadius
  minus the margin, and the ring element's own is 2 less. It must paint above the fill.
- **Rounding.** WinUI rounds a text's size up to the device pixel, and so also the offset of centered
  content. Browsers keep fractions, which blurs icons (`layout-round.ts`).
- **Optical size.** Segoe UI Variable's size axis follows points, not pixels: text of 11 needs
  `font-variation-settings: 'opsz' 8.25`.
- **Elevation borders.** The darker edge is at the bottom in light and at the top in dark. For accent
  surfaces it is at the bottom in both.
- **Names of brushes.** An app can restyle a control by WinUI's keys. Set every brush of every state with `brush()`,
  `brushes()` or, for a variable in all four states, `states()` (`src/base/brushes.ts`), with the key that the template
  uses in that state. High contrast ignores the names by itself. The build lists them in `custom-elements.json`, and the
  API page shows them. Add the control's prefix to `FAMILIES` in `gallery/src/resources.ts`.
- **Root values win.** A few keys are in `generic.xaml` twice; the one at the root is live. See `REF/README.md`.
- **Presenters.** Some items (ListViewItem, GridViewItem) are drawn in C++ by a presenter, which does not
  use every brush that its template sets. Compare each state with a capture.
- **The source can be newer than the release.** The main branch of microsoft-ui-xaml has changes that
  no release has yet. Where it and a capture differ, follow the capture.
- **LineHeight.** On a TextBlock it adds its space below the text, and CSS `line-height` adds half above.
  For a taller line use `min-height`, with the font's own line-height (1.330078em).
- **Focus rings** of a control whose content is cut off stay inside its box.
- **Height and width.** The inner surface must fill the host (`height: 100%`), or an explicit size
  is ignored.

## Web conventions

- The host is focusable and carries the role and ARIA states through `ElementInternals`. One control is
  one accessible node.
- Where the focus has to be on an inner element, as in a text box, or in a button with a flyout in its slot
  (what is inside a button is hidden from assistive technology), set `delegatesFocus`, put the role and the
  states there, and hand on the page's name and description with `hostLabel()` and `hostDescription()`.
- `npm run check:a11y` opens what the gallery's examples can open. A control that opens something in a new
  way goes in its `OPENERS` and `MUST_OPEN`, and any control gets a line in
  [screen-reader.md](screen-reader.md).
- What a page can set before the children exist, such as `value` or `selectedIndex`, waits for them, and
  has an attribute too: Angular and plain HTML write attributes.
- `input` and `change` are for what the user does. Setting a property from code fires nothing.
- A toggle changes first and then fires `click`. Actions such as submitting wait until after the
  listeners, so that `preventDefault()` works.
- A click in a menu bubbles through its button: listeners compare `e.target` with the button.

- An event's handler must be able to read the new state from the control. React's and Vue's bindings do.

## Testing pitfalls

- The tests run the source. Only `npm run check:bundle` shows what a bundler makes of the package.
- Colors have an 83 ms transition. Wait for it before reading one.
- Do not depend on the speed of `userEvent.keyboard`: on a busy machine two keys can be 150 ms apart.
  Dispatch the events in the page, or take times there.
- The pointer stays where the last test left it. Move it away before testing the rest state.
- Headless pages use overlay scroll bars and emulated scaling rounds half pixels. Use a real 2x for
  comparisons.
- A capture is half a DIP lower than its `.tsv`. From right to left, the `.tsv` has each box's right edge as x.
- A state forced from code does not play its animation, such as the chevron that moves on a press.
- If a full run fails once, find out why. Do not just run it again.
