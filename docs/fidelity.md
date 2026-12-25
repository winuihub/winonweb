# How close it is to WinUI

Each control was put beside the running WinUI control, or the WinUI Gallery's, and compared pixel by pixel, at
twice the usual resolution, in light and dark. This page says what was compared for each one, and what still
differs. The captures themselves are not in this repository.

## Control by control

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
  Items that are added, removed or reordered: the times, distances and curves are those of WinUI's source, and a film of
  the running control has the same to within a frame. Not copied: the entrance of a list when it first shows, and the
  fade when all of its items are replaced. Both show at once here.
- GridView: compared with the running control in 11 scenes, light and dark: selection with and without check boxes,
  hover, press, disabled, focus, a header, tiles of different sizes, scrolling, groups and right to left. 220 boxes are
  on the same device pixel. As in ListView, a disabled item always fades here and the keyboard skips it. High contrast
  follows the template. Items that move to another row follow WinUI's source, and were not filmed.
- TreeView: compared with the running control in 9 scenes, light and dark: one and several levels, hover, press,
  selected, disabled, check boxes in all three states, focus, items with an icon, scrolling and right to left. Every
  box is on the same device pixel. Opening and closing does not move, as a film of the running control shows. High
  contrast follows the template.
- TableView: compared with the running control of Windows App SDK 2.7.1-experimental, the only release line that has it
  so far, in 27 scenes, light and dark: the three densities, all grid lines, hover, press, selected, sorted, focus,
  disabled, a header while its column is resized, column widths, scrolling, banded rows, no rows, no headers and right to left. Every box is on the same
  device pixel. What remains is text anti-aliasing, the band behind the headers, which has square corners in WinUI that
  stick out of the round border, and from right to left the text that is too long, up to a few pixels to the side.
  In WinUI Tab leaves the table from a control in a cell; here it goes on to the next control. High contrast follows
  the source. When a stable release has the control, it has to be compared again.
- MenuBar: compared with the running control in 9 scenes, light and dark: hover, press, open, focus, disabled, two
  open menus and right to left. All 54 boxes are on the same device pixel. High contrast follows the template.
- TitleBar: compared with the running control in 11 scenes, light and dark: buttons, icon, title, content, headers, an
  inactive window, focus, four widths and right to left. Every box is on the same device pixel. Three things differ on
  purpose: WinUI does not mirror the back arrow from right to left in a TitleBar, keeps twice the room for the
  window's buttons at twice the resolution, and brings the title back a little later than it could. Not tried in an
  installed web app or in Electron.
- GridSplitter, ContentSizer and PropertySizer: compared with the Windows Community Toolkit's own controls (8.2) in 6
  scenes, light and dark. No box differs, and no pixel by more than 40 levels. At a limit the Toolkit refuses the last step of a drag, where
  ours goes to the limit. Ours have a name for screen readers; the Toolkit's text for it is missing in 8.2.
- Page transitions (`@winonweb/tokens/motion`): the values are those of WinUI's source, and a film of a running Frame has
  the same to within a frame, in all five transitions, forward and back. In `drill-in` the new page starts when the old
  one is gone, 100 ms later than in WinUI, which shows both.
- CommandBar: compared with the running control in 26 scenes, light and dark: the three label
  positions, minimal and hidden bars, open with its menu (with and without icons, checks and
  shortcuts), hover, press, checked, disabled and focus in the bar and in the menu, content,
  right to left, nine widths of dynamic overflow and an overflow order. Every box is where the
  dump has it, the same commands move into the menu at each width, and the pixels differ only in
  text anti-aliasing and at the toggle's rounded corners. Not copied: WinUI's tooltips ("See
  more", and a command's shortcut), the hysteresis with which it brings commands back as the bar
  grows, and a bar that opens upwards when there is no room below (here only its menu goes
  above). High contrast follows the template and was not compared with a capture.
- DatePicker and TimePicker: compared with the running controls in 19 and 13 scenes, light and dark.
  Everything is within a device pixel, but for the year's text in the flyout, which is half a DIP
  higher here. The flyout's opening motion and the speed of a spun column are our own, and high
  contrast follows the template.
- RatingControl: compared with the running control in 14 scenes, light and dark. Not copied: pictures
  or other glyphs in place of the stars. Hover follows the source, and high contrast the template.
- CalendarView: compared with the running control in 26 scenes, light and dark. Text is up to half a
  DIP to the side, where WinUI snaps it. It turns by a page, where WinUI scrolls on between months and
  animates it. Blackout days, hover, press and high contrast follow the source and the template, and
  were not compared with a capture.
- CalendarDatePicker: compared with the running control in 16 scenes, light and dark. Its date styles
  are the browser's, so that a full date has a comma after the weekday where WinUI's has none. High
  contrast follows the template.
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

The only visible
difference: in dark, the Gallery draws ProgressBar's error state in the light theme's red. We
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
