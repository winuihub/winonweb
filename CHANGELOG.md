# Changelog

The packages `@winonweb/tokens`, `@winonweb/components`, `@winonweb/react` and `@winonweb/vue` are
released together, with the same version. [todo.md](todo.md#versioning) says what the numbers mean.

## Unreleased

- **A plugin for coding agents**, `winui-prototype`, from this repository: its skill `prototype` turns an idea
  into a clickable page, and `build-native` turns that page into a WinUI 3 app. See the
  [README](README.md#from-a-web-prototype-to-native-winui).
- **CommandBar**: WinUI's tooltips. The "..." button says "See more" or "See less" (`see-more-label` and
  `see-less-label`), and a command in the bar with an `accelerator` says it too: "Add (Ctrl+N)". A tooltip of your
  own on a command goes first.
- **Flyouts, menus, ComboBox, CommandBar, DatePicker, TimePicker and NavigationView's menus** close on a scroll only
  when it moves what they belong to. Opened by script right after a scroll (`scrollIntoView()`, then `open`), they
  no longer close at once, and a list that scrolls elsewhere on the page does not close them.
- **CheckBox and RadioButton**: the lines of a wrapped label are as close as WinUI's (18.6 pixels, not 20), and the
  CheckBox's box is centered on them.
- **MenuFlyout, ComboBox and NumberBox**: the shadow shows through the border of the menu, list or popup, as in
  WinUI. The border is now part of its shadow, so `::part(menu)`, `::part(listbox)` and `::part(popup)` have a
  `box-shadow` where they had a `border`.
- **InfoBar and TeachingTip**: the corners of the close button's focus ring are as round as WinUI's.

## 0.1.0-beta.2 (December 22, 2026)

New pages on npm. The controls and the tokens are the same as in beta.1.

- **READMEs** that start with what each package is, how to install it and which controls it has, with
  examples that were tried.
- **Corrected**: the size of all controls together (132 kB gzipped), and the list of what `v-model` binds
  in Vue.
- **npm's `latest`** is the newest beta until there is a stable version, so that a plain `npm install` gets it.

## 0.1.0-beta.1 (December 22, 2026)

The first beta. Names and APIs may still change.

- **Tokens**: WinUI 3's colors, type, shape, elevation and motion as CSS custom properties, in light,
  dark and high contrast, with any accent color. Also as typed JavaScript and as JSON.
- **39 controls** as web components, in HTML or any framework: 36 of WinUI 3, and Segmented,
  SettingsCard and SettingsExpander of the Windows Community Toolkit.
- **React and Vue packages** with XAML's names, typed properties and events, and `v-model` in Vue.
- **Server rendering** works in Next.js, Nuxt and Angular, each tried with all or most of the controls.
- **Accessibility**: every control is checked with axe in light, dark and high contrast, also with its menu,
  list or dialog open. Not yet tried with a real screen reader.
- **Icons on every system**: WinUI's own on Windows, and Microsoft's Fluent UI System Icons elsewhere.
- **One script and one stylesheet** with every control, for pages without a build, at
  `https://cdn.winuihub.com/winonweb/`.
