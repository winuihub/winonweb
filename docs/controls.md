# What each control does

Which of WinUI's behavior each control has. To try them, use [the gallery](https://winuihub.com/winonweb/).
How closely they match is in [fidelity.md](fidelity.md), and what comes next in [todo.md](../todo.md).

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
   Escape and light dismiss). MenuBar (menus in a row; a press opens one, and the pointer and the arrow
   keys then go from menu to menu; one stop for Tab).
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
   first; one stop for Tab and arrow keys between the steps). TitleBar (back and pane buttons, icon,
   title and subtitle, content in the middle that the title makes way for; gray while the window is not
   active; the real title bar of an installed web app, clear of the window's own buttons).
6. **Collections.** Done: ListView (no, single, multiple or extended selection; check boxes that
   slide in; ranges with Shift; items that can be pressed; groups with headers that stay in
   view; a header and a footer; WinUI's keys, Page Up and Page Down among them). GridView (the same with
   tiles in rows, all as big as the first; arrow keys in both directions; the same motion). TreeView
   (items in items, also added when a parent opens; one item selected, or several with check boxes where a
   parent follows its children; WinUI's arrow keys). TableView (columns with a width in pixels, `auto` or
   stars; sorting by a click or the keyboard, with a comparer and a cycle of one's own; resizing by
   dragging, a double click or Alt and the arrows; one selected row; three densities; grid lines; cells
   with controls in them; a text for when there are no items).
7. **Windows Community Toolkit.** Done: SettingsCard (icon, header, description and any
   control; wraps by its own width; clickable as a whole; compact toggle switches; names
   its control after the header), SettingsExpander (a card that opens to a list of them,
   with an items header and footer), Segmented (its standard, pivot and button styles; one
   or more items selected; equal widths; arrow keys that move focus, Space or Enter to select),
   GridSplitter (changes the columns or rows of a CSS grid on both sides, within their `minmax()`),
   ContentSizer (changes the size of one element) and PropertySizer (changes a number, such as the
   width of a NavigationView's pane). All three by dragging and with the arrow keys.
