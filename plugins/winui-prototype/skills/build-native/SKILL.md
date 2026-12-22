---
name: build-native
description: "Build a native WinUI 3 app in C# and XAML from a web prototype made with WinOnWeb (`win-*` elements, `@winonweb/*` packages): which XAML control, property, event and theme resource each part becomes, how CSS layout becomes panels, and how to compare the result with the prototype. Use when someone has such a prototype and wants the real Windows app, a page of one, or its XAML. Not for making the prototype (the prototype skill), and not for porting WPF or websites that do not use WinOnWeb."
---

# Build the WinUI app from its prototype

A WinOnWeb prototype is a precise brief: every `win-*` element stands for the WinUI control of the same name, at the
same size and in the same colors. So the look is mostly settled. The work is in what a prototype does not have: pages,
view models, storage, and Windows itself.

**Copy what it looks like and what it does. Do not copy how it is written.** Code that builds list items from strings
becomes a `DataTemplate`, not C# that builds controls.

## 1. Read the prototype

Read all its code, and `NOTES.md` if there is one. Open it, if you can, and take a screenshot of each page in light and
dark (`?theme=dark`, if it came from the starter): you compare with them at the end. Then list:

- **Pages and dialogs**, and how people get from one to another.
- **Things**: each kind of data with its fields and types. These become the models.
- **Actions**, with what they change: also totals, counts, disabled buttons and messages.
- **States**: empty, invalid, deleting, narrow window.
- **What is pretended**: data in memory, a switch that does nothing. The app has to do it for real, or the user has to
  hear that it does not. Ask if it is not clear how far to go: "reminders", for example, are scheduled notifications,
  which need an entry in the manifest and a single running copy of the app.
- **Texts that are only true on the web**, such as "Reload the page". They need other words.

Check the list at the end. What is not on it gets lost.

## 2. Set up

If skills for WinUI are installed, such as Microsoft's `winui` plugin (`winui-dev-workflow`, `winui-design`), follow them
for creating, building and running the app: this skill is only about the translation. If not, and WinApp CLI is there
(`winget install Microsoft.WinAppCli`):

```powershell
winapp new --name MyApp --template winui-mvvm --template-version latest --use-defaults
winapp run . --detach
winapp find-api members NavigationView --project-dir .   # does a property exist? Ask, do not guess
```

In an app that exists already, keep its structure, its MVVM library and its styles.

`win-settings-card`, `win-settings-expander` and `win-segmented` are from the Windows Community Toolkit:

```powershell
dotnet add package CommunityToolkit.WinUI.Controls.SettingsControls
dotnet add package CommunityToolkit.WinUI.Controls.Segmented
```

```xml
xmlns:toolkit="using:CommunityToolkit.WinUI.Controls"
```

## 3. Translate

[references/recipes.md](references/recipes.md) has code for the parts that go wrong most often: the window and its size,
dialogs, narrow and wide, lists with groups, money and dates. Read it before you write the window and the first page.

### Controls

The name is the tag's, without `win-`: `win-toggle-switch` is `ToggleSwitch`. Properties are mostly the same too, and
where they are not, [references/controls.md](references/controls.md) has WinUI's name. Look up each element that the
prototype uses; the differences are where the errors come from.

```html
<win-toggle-switch id="remind" header="Reminders" checked></win-toggle-switch>
```

```xml
<ToggleSwitch Header="Reminders" IsOn="{x:Bind ViewModel.Remind, Mode=TwoWay}" />
```

An attribute that is a fixed text stays in the XAML. One that a script reads or sets becomes a binding to the view
model.

### Colors, type and shape

| Prototype | XAML |
| --- | --- |
| `var(--win-text-fill-color-secondary)` | `{ThemeResource TextFillColorSecondaryBrush}`: the same words in capitals, and `Brush` |
| `var(--win-type-body-strong)`, `.win-body-strong` | `Style="{StaticResource BodyStrongTextBlockStyle}"` |
| `var(--win-accent-base)` | `{ThemeResource SystemAccentColor}`, which is a `Color` |
| `var(--win-corner-radius-control)`, `-overlay` | `{ThemeResource ControlCornerRadius}`, `{ThemeResource OverlayCornerRadius}` |
| `.win-card` | `Border` with `CardBackgroundFillColorDefaultBrush`, `CardStrokeColorDefaultBrush`, `BorderThickness="1"` and `OverlayCornerRadius` |
| `.win-mica`, the page's background | `<MicaBackdrop />` on the window, and no background on the root |
| `--win-elevation-*`, `--win-acrylic-*` | nothing for flyouts, menus and dialogs: they have their own |
| `&#xE80F;` in the icon font | `<FontIcon Glyph="&#xE80F;" />` with the same code |
| `data-win-theme="dark"` | `RequestedTheme` of the window's root element |

A `px` is a WinUI pixel: write the same number. No hex colors, also not for "just this one".

### Layout

| CSS | XAML |
| --- | --- |
| a column or row with `gap` | `StackPanel` with `Spacing`; `Orientation="Horizontal"` |
| `1fr auto`, `flex: 1`, `justify-content: space-between` | `Grid` with `*` and `Auto` columns, and `ColumnSpacing` |
| a parent that scrolls | `ScrollViewer`, but never around a `ListView`, which scrolls itself: what scrolls with the list goes in its `Header` |
| a list that fills the rest | a `Grid` row of `*`. In a `StackPanel` it gets endless height and does not scroll |
| `max-width` | `MaxWidth`, and `HorizontalAlignment="Stretch"`. That centers it: for left, put it in a `*` column with a `MaxWidth` |
| `flex-wrap`, a grid of cards | `ItemsRepeater` with `UniformGridLayout`, or `GridView` |
| `@media (max-width: ...)` | a `VisualState` for each width, and each with an `AdaptiveTrigger`: the narrow one has `MinWindowWidth="0"` |
| `[hidden]` | `Visibility`, bound to the state. A row of a `Grid` that is empty still takes its `RowSpacing` |
| `text-overflow: ellipsis` | `TextTrimming="CharacterEllipsis"` on the `TextBlock` |

### Structure

- **Window**: `TitleBar`, with `ExtendsContentIntoTitleBar = true` and `SetTitleBar(AppTitleBar)`; below it the
  `NavigationView` with a `Frame` in it. Each page of the prototype is a `Page`. Set the window's size, or it is far bigger
  than the prototype.
- **Settings**: the NavigationView has the item. In `SelectionChanged`, `args.IsSettingsSelected` says that it was chosen.
- **Lists**: `ObservableCollection<T>` in the view model and a `DataTemplate` with `x:DataType`. What a row shows, such as a
  formatted price, is a property of the item, with `PropertyChanged` if it can change.
- **Dialogs**: a `ContentDialog` in a file of its own if it has fields, with `DefaultContentDialogStyle`. Set `XamlRoot`
  and `RequestedTheme` before `ShowAsync()`. As on the web, only one can be open: a second throws.
- **Totals and counts**: computed in the view model, and raised again when the collection or an item changes.
- **Input**: `NumberBox.Value` is `NaN` when empty, and `CalendarDatePicker.Date` can be null. Check a form when and how the
  prototype does it: errors under the fields, or a button that is disabled.
- **ComboBox** is as wide as its selected item, and changes with it. Give it a `MinWidth`.
- **Dates and money** in the way of the user's region, not with the prototype's symbols.
- **Shortcuts**: the text that `accelerator` shows becomes a real `KeyboardAccelerator`.

## 4. What the prototype cannot tell you

Do these without being asked, because an app without them is not finished:

- **Keep the data** between starts, and the settings, the theme among them. A JSON file in
  `ApplicationData.Current.LocalFolder` is enough for a small app. Values that are computed do not belong in it.
- **The sample data**: decide what the first start shows, and tell the user. An empty app is right for a release. Samples
  help to compare, but must not cause notifications or pass for real data.
- **Names for screen readers**: `AutomationProperties.Name` wherever the prototype has `label` or `aria-label`, on each
  button whose content is not plain text (also with an icon and a text), and on a button with only an icon a tooltip too.
- **Errors**: a file that cannot be read must not lose the data or stop the app.

And do not add what nobody asked for. A new feature is the user's to decide.

## 5. Compare

Build without warnings, start the app, and put it beside the prototype's screenshots: each page and dialog, in light and
dark, at the prototype's width and in a narrow window. Also open each page while the window is already narrow.

- Same controls, order, texts, icons and sizes; same alignment of the title and the content.
- Then every action on your list from step 1, with the empty state and wrong input. Close the app and start it again:
  is the data there?
- A few differences are right: Windows' own window buttons, text that is drawn a little differently, WinUI's motion.

Fix the rest. If you cannot run the app or see it, say so instead of assuming that it is fine.

At the end, tell the user what was built, what differs from the prototype and why, and what is still pretended.
