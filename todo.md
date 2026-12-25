# To do

What comes next, in order within each section. Update this file in the same commit as the
work: tick an item when it lands, and add any gap found on the way. What is already done is
described in [docs/controls.md](docs/controls.md).

A control is done when it has:

- its spec and Gallery captures in the reference store (`../../ref/winui3`)
- a match with the Gallery in size, position and colour, in light and dark
- high contrast, keyboard and screen-reader support
- tests passing in Chromium, Firefox and WebKit
- a demo, a page in the gallery (`gallery/src/controls`), a README entry and an updated
  `custom-elements.json`

## First release: 0.1.0-beta.1

Proposed before NavigationView, so that feedback on the API comes while it is cheap to
change. See [Versioning](#versioning) for the numbers.

To decide:

- [x] Name: WinOnWeb, with the scope `@winonweb` and the prefix `win-`. The organization
      `winonweb` on npm is ours since December 2026.
- [x] Home: `winuihub/winonweb` on GitHub, public
- [x] License: MIT

For the owner of the repo:

- [x] Web addresses: `cdn.winuihub.com` for the CDN files, and `winuihub.com/winonweb/` for the gallery
- [x] npm: register the `@winonweb` name

To do:

- [x] `LICENSE` file, with the notices of WinUI, the Windows Community Toolkit and Lit
- [x] README for `packages/components`
- [x] Exact versions between the packages (`npm run set-version`)
- [x] Changelog, and the `repository` field in each `package.json`
- [x] One script and one stylesheet for CDNs
- [x] Icons on systems without Segoe Fluent Icons (all but Windows): a font from Fluent UI System Icons
- [ ] Look at the gallery on a real Mac, iPhone and Android phone
- [x] React and Vue packages
- [x] Install the packed files in small React (18) and Vue apps
- [x] The same in Angular, and in Next.js and Nuxt. The apps are in the reference store
      (`tools/framework_apps`): try them again before a release.
- [x] GitHub Actions: run the tests on every push
- [x] GitHub Actions: publish to npm once a release is approved, then to the CDN. Switched off until it is
      set up: [docs/releasing.md](docs/releasing.md).
- [x] `cdn.winuihub.com` is online, with the files of each version on npm
- [x] The gallery at `winuihub.com/winonweb/` (in the site's own repo)
- [x] Publish the first beta by hand, under npm's `beta` tag
- [ ] Set up releases from GitHub, just before the next one ([docs/releasing.md](docs/releasing.md))

## Next: the gallery

- [ ] A real page for each control (`/winonweb/navigation-view/`), because search engines take all `#/` addresses
      for one page. Each needs its own title, description, share tags and readable text, made by the build from
      `gallery/src/controls`, and a `sitemap.xml`. The old `#/` addresses have to go on working. Then change the
      links in README.md, once winuihub.com has the new build.

## Next: WinUI controls

- [x] ComboBox: editable

## Later: WinUI controls

- [ ] SplitMenuFlyoutItem
- [ ] TableView: compare it again when a stable Windows App SDK has it. Ours follows 2.7.1-experimental.

## Windows Community Toolkit controls

Popular ones, in order of their package's NuGet downloads (December 2026, WinUI 3
packages). Downloads count packages, not controls, so this is a guide and not a ranking.

- [ ] MarkdownTextBlock (553k). The 7.x control; its rewrite is in Toolkit Labs.
- [ ] ColorPicker and ColorPickerButton (127k)
- [ ] TokenizingTextBox (127k). Builds on AutoSuggestBox.
- [ ] RangeSelector (103k). Extends our Slider.
- [ ] ImageCropper (56k)

Left out because CSS already does the job: the Primitives package (667k; WrapPanel,
DockPanel, UniformGrid, StaggeredPanel and similar), HeaderedControls (122k) and
LayoutTransformControl (93k). DataGrid (651k) is only in the 7.x toolkit; WinUI's own TableView is here instead.

## Known gaps in finished controls

- [x] MenuFlyout, ComboBox and NumberBox popups: let the shadow show through the border, as
      Flyout and TeachingTip do
- [ ] ComboBox: the chevron is the font's U+E70D; WinUI's AnimatedIcon draws it narrower and
      heavier (capture app, ecb_a0_rest), in both modes
- [ ] Editable ComboBox: a touch does not open the list as it does in WinUI, and the list does not
      move for an input method's candidate window
- [x] Flyouts, ComboBox, CommandBar and the date and time pickers: opened by script in the same moment
      as the page scrolls (`scrollIntoView()`, then `open`), they close at once, because the scroll is
      reported after. They could close only when their anchor has moved.
- [x] InfoBar: the close button's focus ring has too tight a corner
- [ ] ContentDialog: calibrate the shadow against the Gallery
- [ ] ContentDialog: check the title's optical size (36 now; NavigationView's header suggests 15)
- [ ] Acrylic: the fill is about 2 colour levels off the Gallery's
- [ ] NavigationView: items as real links (`href`), so that they open in a new tab
- [ ] NavigationView: an open overlay pane does not keep Tab inside it
- [ ] TabView: reorder by touch (a touch scrolls the strip now), move tabs between views, tear
      a tab out, and a colour per tab (WinUI's Background and Foreground on TabViewItem)
- [ ] BreadcrumbBar: the focus ring in its menu follows the template, but no capture shows it
- [x] CommandBar: WinUI's tooltips ("See more" and "See less" on the "..." button, and a command's
      shortcut, "Add (Ctrl+N)")
- [ ] CommandBar: commands come back as soon as they fit; WinUI waits until there is a little more
      room (its restore threshold)
- [ ] CommandBar: a bar with no room under it opens upwards in WinUI (CompactOpenUp); here only the
      menu goes above
- [ ] CommandBar: AppBarButton's own Flyout, AppBarElementContainer, and access keys
- [ ] ListView: virtualization (every item is in the page now), dragging to reorder, swiping,
      and loading more items at the end. Up to about 5000 rows of text are fine without it. Loading more is the
      cheap next step. `content-visibility` is not: it makes scrolling jerky in Firefox and Safari
- [ ] ListView: removing an item from a list of 3000 takes half a second in Safari (WebKit), and not in the others
- [ ] ListView: text in items with their own layout, in the header and in the footer is one device
      pixel higher than WinUI's at 2x
- [ ] GridView: virtualization and dragging to reorder, as in ListView; WinUI's vertical orientation, MaximumRowsOrColumns
      and fixed ItemWidth and ItemHeight
- [ ] TreeView: reordering by dragging or Alt+Shift+arrows, which WinUI has on by default. It would move the page's own
      elements, which React and Vue do not expect, so it needs an event that asks the page to do it. Also
      virtualization, and typing the first letters of an item
- [ ] TableView: editing cells, grouping, frozen columns, virtualization (1000 rows show in about 0.3 seconds in Chromium
      and 0.6 in Firefox and Safari, 3000 in 1 to 2), a tooltip for text that is cut off, and rows that are disabled
- [ ] MenuBar: access keys (Alt, then a letter)
- [ ] TitleBar: try it as the real title bar of an installed web app and in Electron
- [ ] SelectorBar, Segmented, ListView and AutoSuggestBox: WinUI's thin scroll bar over a bar or list that
      scrolls
- [ ] Segmented: Ctrl+click or Ctrl+Space to deselect the only selected item, as a ListView can
- [x] CheckBox (and probably RadioButton): the lines of a wrapped label are 20 apart, WinUI's 18.6
- [ ] CalendarView: it turns by a page, where WinUI scrolls on between months, and nothing in it
      moves (WinUI animates the turn and the change of view)
- [ ] CalendarView: only the Gregorian calendar (CalendarIdentifier); no density bars, no
      NumberOfWeeksInView and no DayOfWeekFormat. CalendarDatePicker has four date styles, not
      WinUI's DateFormat patterns
- [ ] DatePicker: only the Gregorian calendar (WinUI's CalendarIdentifier), and no min or max date
      within a year
- [ ] DatePicker and TimePicker: the flyout's open animation and the speed of a spun column are
      guessed, and their up and down buttons are an acrylic of our own

Taken from WinUI's templates and source, not yet compared with the running Gallery:

- [ ] Hover and pressed states of the controls built before SettingsCard, other than SplitButton
      and DropDownButton. The capture app made for SettingsCard can show them
      (`tools/capture_app` in the reference store).
- [ ] Open, close and other running animations, ListView's check boxes and indicator among them
- [ ] Expander: disabled state and focus ring
- [ ] NavigationView: the minimal pane, separators and the two-list split
- [ ] TabView: a tab on its way during a drag
- [ ] TeachingTip and Flyout: the other placements, and the flip when there is no room
- [ ] MenuFlyout: the narrow padding used for mouse, pen and keyboard
- [ ] TextBox, PasswordBox and NumberBox: focused in dark
- [ ] CommandBar: high contrast and the open and close animations
- [ ] MenuBar, GridView, TreeView, TableView, TitleBar and the sizers: high contrast
- [ ] Editable ComboBox: high contrast, the list opening above the box, and the open animation

## Project

- [ ] Gallery: an automated check that uses it as a person would, in three browsers. The script
      used so far is `tools/compare/gallery_use.mjs` in the reference store.
- [ ] Tests: a DropDownButton test stalled once in WebKit, in about 36 runs. Cause unknown.
- [ ] Angular type declarations from the manifest
- [x] Docs site: the gallery, with a page for each control
- [ ] Gallery: more examples on the nineteen pages that have only one
- [x] Gallery: the tokens (color, type, icons) as a section of its own
- [ ] Remove `site`, which the gallery's section Design replaces
- [ ] Visual regression tests against the Gallery captures
- [x] axe accessibility checks: `npm run check:a11y`, also on GitHub
- [ ] An hour with Narrator and [the checklist](docs/screen-reader.md), by a person. Then NVDA and VoiceOver.
- [ ] Keyboard and screen-reader tests for every control

## Beyond controls

What else a WinUI app is made of. The colors, border brushes, type, materials, shadows and the remembered theme are done.

- [x] Restyling names (WinUI's lightweight styling) for every control: `src/base/brushes.ts`
In the suggested order. First what makes an app feel like WinUI:

- [x] Motion: page transitions (`@winonweb/tokens/motion`), and a ListView whose items move
- [ ] More motion: the same moves for a list or grid of one's own, WinUI's first entrance of a list, and an image that
  travels from one page to the next (ConnectedAnimation)
- [ ] Icons by name (`icon="Save"`, as WinUI's Symbol), and more of them outside Windows
- [ ] Compact sizing: WinUI's compact mode (`Compact.xaml`), with tighter controls and lists
- [x] A title bar that also works in an installed web app
- [ ] WinUI's thin scroll bars for a page's own content

What real apps need:

- [ ] NavigationView: items as real links (see the known gaps)
- [ ] ListView: large lists, dragging to reorder and loading more (see the known gaps)
- [ ] Keyboard: accelerators that also run their command where they only show it now, and access keys (Alt, then a letter)
- [ ] Languages: one place to translate the texts of all controls ("See more", "Close"), not one on each control
- [ ] TypeScript without React or Vue: `addEventListener('itemclick', (e) => e.detail)` on a `win-*` element. Now `e` is an
      `Event`, and needs a cast to the type that its guide names.

What helps people start with it, and trust it:

- [x] Guides for coding agents in the packages, and the skill `build-app` that uses them
- [ ] `build-app` tried by an agent that has not seen this repository, in an empty project and in one that exists
- [ ] Starter templates: an app shell, a settings page, and a list with details, in HTML, React and Vue. The
      plugin's skills could start from them.
- [ ] Pictures compared with the Gallery's by a script, and an hour with Narrator (see Project). Before 0.1.0.

## Versioning

Semantic versioning. Tokens, components, React and Vue always release together with the same number.

| Version | Meaning |
| --- | --- |
| `0.1.0-beta.x` | The first 39 controls. Names and APIs may still change. Installed with `@beta`. |
| `0.1.0` | Beta feedback fixed |
| `0.2.0`, `0.3.0`, ... | New controls. Breaking changes allowed, and listed in the changelog. |
| `1.0.0` | Stable API: breaking changes only in major versions |

Breaking: renaming or removing a tag, property, event, slot, CSS part or `--win-*` token.
Small visual corrections towards WinUI are fixes.
