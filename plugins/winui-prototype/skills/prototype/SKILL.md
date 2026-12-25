---
name: prototype
description: "Turn an idea into a clickable web prototype that looks and behaves like a Windows 11 app, with WinOnWeb (WinUI 3 controls as web components, `win-*`). Use when someone asks to mock up, sketch, design, prototype or try out a Windows or WinUI app or screen, before it is built for real. Not for an app that already uses a `@winonweb` package or is to be a real web app, and not for writing XAML: the build-native skill turns the result into a WinUI 3 app."
---

# Prototype a Windows app

The result is one HTML file that opens in a browser: real controls, sample data, and the main task working from
start to end. Someone should be able to click through it and say "yes, build that" or "no, change this". It also has
to survive the next step, where each control becomes the WinUI control of the same name.

WinOnWeb is newer than most training data. Its names look like WinUI's and like HTML's, but are not always either.
**Take every name from the files here, not from memory.** A browser ignores a wrong one without an error.

## 1. Decide what to build

Settle these from the request, and write down what you assumed:

- **Who** it is for, and the **one task** they came to do.
- **Screens**: as few as show the idea, usually two to four with settings.
- **Things** in it (a subscription, a photo), and what people do with them: add, open, change, delete.

Ask only if the answer would change the whole app. Otherwise choose, build, and say what you chose.

Then pick the shape. Not every app is a pane at the side:

| The app is | Shape |
| --- | --- |
| a few sections, or a list with settings | `NavigationView`, as in the starter |
| documents that people open and close | `TabView` over the whole window |
| one job on one screen, such as a converter | no navigation: one column, in a small window |
| a list beside the details of what is selected | two columns: `ListView`, then the details |
| only settings | `SettingsCard` and `SettingsExpander` in one column |

## 2. Start from the starter

Copy [assets/starter.html](assets/starter.html) and change it. It has the window's frame, pages, a list with an empty
state and a menu on each row, one dialog to add and edit, a question before deleting, a settings page and the theme
switch, each done the way that works. Remove what the app does not need.
`#settings` in its address opens that page, and `?theme=dark` sets the theme: use them for screenshots.

Keep the exact version in the two CDN addresses. The guides here are for that version.

This page is for trying an idea. If the user wants the app itself, in a project with React, Vue or another framework,
that is the `build-app` skill of the plugin `winonweb`. Without that plugin, use `@winonweb/react`, `@winonweb/vue` or
`@winonweb/components` with `@winonweb/tokens`, and take the names from the `guides` folder in the package.

## 3. Choose the controls

Read the guide of each group you use before writing its markup. They are short, with every attribute, event and slot,
and an example.

| For | Control | Guide |
| --- | --- | --- |
| The app's pages | NavigationView | [navigation](references/controls/navigation.md) |
| Views of one page: recent, shared | SelectorBar, or Segmented for a compact choice | navigation, [toolkit](references/controls/community-toolkit.md) |
| Open documents; a path of folders | TabView; BreadcrumbBar | navigation |
| Items to choose or open; pictures or tiles | ListView; GridView | [collections](references/controls/collections.md) |
| Things with several values to compare or sort; things in things | TableView; TreeView | collections |
| An action; the main one on the page | Button; `appearance="accent"`, one per view | [basic input](references/controls/basic-input.md) |
| More actions on an item or a page; the menus of an editor | MenuFlyout; CommandBar; MenuBar | [menus](references/controls/menus.md) |
| On or off, at once; yes or no in a form | ToggleSwitch; CheckBox | basic input |
| One of two or three; one of more | RadioButtons (`win-radio-group`); ComboBox | basic input |
| An amount to feel out; an exact number | Slider; NumberBox | basic input, [text](references/controls/text.md) |
| Text; a password; a search | TextBox; PasswordBox; AutoSuggestBox | text |
| A date near today; a known date such as a birthday; a time | CalendarDatePicker; DatePicker; TimePicker | [date and time](references/controls/date-time.md) |
| A question that has to be answered, a short form | ContentDialog | [dialogs](references/controls/dialogs-and-flyouts.md) |
| A small question beside a button; a hint | Flyout; TeachingTip | dialogs |
| A message in the page; a wait; a count | InfoBar; ProgressRing or ProgressBar; InfoBadge | [status](references/controls/status-and-info.md) |
| A setting; a setting with more under it | SettingsCard; SettingsExpander | toolkit |
| Details most people skip; the top row of the window | Expander; TitleBar | [layout](references/controls/layout.md) |
| Two parts that share the room, to resize | GridSplitter | toolkit |

**Not in WinOnWeb yet**: ColorPicker, PersonPicture and others, and editing in the cells of a TableView. Say so, and use
what comes closest: a tile with initials for a person, a dialog to edit a row. Never invent a
`win-*` element, and never build a look-alike of a control that exists.

What the guides leave out, because it is the same everywhere: `disabled`; `label`, a name for screen readers where there
is no `header`; and on fields `required`, `name` and a `description` slot below the field.

**Icons** are characters of Windows' icon font. Take the codes from [references/icons.md](references/icons.md). For a brand or a person, use a
tile with an initial, not a logo: `--win-system-fill-color-neutral-background` behind `--win-text-fill-color-primary`.

## 4. What trips people up

- **Events are lowercase, without hyphens**: `selectionchanged`, `itemclick`, `primarybuttonclick`. The input controls
  fire the usual `input` and `change`.
- **Titles are `heading`** on ContentDialog, InfoBar and TeachingTip. `title` would be a browser tooltip.
- **What is on by default is turned off with `no-`**: `no-settings`, `no-close`. `settings-visible="false"` does nothing.
- **`value` and `selected-index` as attributes are only the start.** Read and set the property afterwards: `box.value`.
- **The page's title goes in the `header` of the NavigationView.** An `<h1>` in the page ends up under the menu button
  in a narrow window.
- **A dialog is asked, not shown**: `if (await dialog.show() === 'primary')`. Only one can be open, so ask "Delete?" after
  the first has closed, with `default-button="close"`: Enter must not delete.
- **Check a form when its button is pressed**, with `preventDefault()` in `primarybuttonclick` and errors under the fields.
  A button that is disabled until all is right stays disabled while someone still types in a NumberBox.
- **NumberBox is `NaN` when empty**, and has its new `value` at `change`, not yet at `input`. Dates are text: `2026-03-14`.
  For money, set `box.formatter = { format: (number) => text, parse: (text) => number or null }`.
- **An error under a field** is an element with `slot="description"`, added when there is an error and removed after. An empty
  one takes up room.
- **A list row has 16px of its own at the start**, and the header of a group 12px. So the list needs a margin of -16px for
  the text of its rows to line up with the page.
- **A list that is drawn again loses the focus.** Put it back on the row, a frame later, as `focusRow` in the starter does.
- **No element's `id` is the same as the page's address after `#`**: Tab would start there and skip the menu.
- **A list draws all its items.** Show a hundred, not ten thousand.
- **Keep the script in the page.** Opened from disk, a browser refuses a module script in a file beside it.
- **Wait for the controls** before using their properties: `await customElements.whenDefined('win-navigation-view')`.
- **Text from people goes in with `textContent`**, not `innerHTML`.
- **Everything needs a name**: `header`, `label` or `aria-label`, also for a button with only an icon, which gets a
  `<win-tooltip>` too. That icon is the button's content; the `icon` slot is for one beside a label.

## 5. Make it look like Windows

- **Colors only from tokens**, never a literal color: they make light, dark and high contrast work, and each is a WinUI
  resource with the same name. All names are in [references/tokens.md](references/tokens.md). These do most of the work:

  | Token | For |
  | --- | --- |
  | `--win-text-fill-color-primary`, `-secondary`, `-tertiary` | text, less important text, hints |
  | `--win-accent-text-fill-color-primary` | text or an icon in the accent color |
  | `--win-card-background-fill-color-default`, `--win-card-stroke-color-default` | a card and its border |
  | `--win-divider-stroke-color-default` | a line between parts |
  | `--win-subtle-fill-color-secondary` | something of your own under the pointer |
  | `--win-system-fill-color-success`, `-caution`, `-critical` | status, always with a word or an icon |

  Classes do it too: `.win-card`, `.win-title`, `.win-subtitle`, `.win-body-strong`, `.win-caption`, `.win-text-secondary`.
- **Type** from the ramp: `font: var(--win-type-title)`. Titles 28, sections 14 semibold, text 14, small text 12.
- **An accent color** of the app's own is one call, after which every control follows. Leave it out unless asked: people
  choose their accent in Windows.

  ```js
  import { applyAccent } from 'https://cdn.jsdelivr.net/npm/@winonweb/tokens@0.1.0-beta.5/dist/js/accent.mjs';
  applyAccent('#107c10');
  ```
- **Space** in steps of 4: 4 between setting cards, 8 between buttons, 16 between fields, 24 between sections.
- **Lay out with flex and grid only.** They become StackPanel and Grid. No floats and no measured positions.
- **Quiet**: one accent button per view, no gradients, no emoji, no hero banner, no marketing copy. Labels in sentence
  case: "Add subscription". Buttons say what they do: "Delete", not "OK".

## 6. Make it work

- The main task works from start to end: what is added shows in the list, the total and the counts change with it.
- Sample data looks real: different lengths, one long name, dates near today, amounts in one currency.
- Show the states someone will ask about: empty, invalid input, and an undo or a question before deleting.
- Nothing is dead. A control that does nothing yet is left out, or says so.
- No fake backend. Data may live in memory; if it is kept in `localStorage`, give settings a way to reset it.

## 7. Check it

1. Run `node scripts/check.mjs <file>` from this skill's folder. It finds elements, attributes, slots and events that do
   not exist, and a few that do something else. Without Node, compare each name with the guides.
2. Open it in a browser, if you have one, and look at every page: in light and dark, at 1100, 800 and 500 wide. Look for
   text that is cut off, things that touch or overlap, and a scrollbar across. The console has to be empty. If you can
   emulate `forced-colors: active`, look at the list in it, with the pointer on a row.
3. Do the main task with the keyboard alone: Tab, arrows, Enter, Escape.

Say what you could not check. In a tab that is not in view, animations stop halfway: that is the tab, not the page.

## 8. Hand it over

Save `NOTES.md` beside the prototype. The build-native skill starts from it, and so can a developer:

```markdown
# <App>: prototype notes
What it is and who it is for, in two sentences.
## Screens         each with its address and what can be done there
## Decided         what you assumed, and what the user decided
## Only pretended  what the native app has to do for real: storage, notifications, sign-in
## No WinUI match  what is not a control of the same name, and what is meant instead
```

Then tell the user in a few lines: how to open it, what works, what you assumed, and what is not real yet. When they
are happy with it, there are two ways on, and the notes serve both: `build-native` makes the native WinUI app, and
`build-app`, in the plugin `winonweb`, makes a real web app of it.
