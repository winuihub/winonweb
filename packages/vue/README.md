# @winonweb/vue

**WinUI 3 controls for Vue.** Buttons, dialogs, navigation, pickers and more that look and behave like the ones
in Windows 11 apps, with `v-model` and slots. For Vue 3.4 and later, with TypeScript types.

[![A settings page made with WinOnWeb](https://raw.githubusercontent.com/winuihub/winonweb/main/docs/images/winonweb-light.png)](https://winuihub.com/winonweb/)

**[Try every control in the gallery](https://winuihub.com/winonweb/)**, with code to copy and the API.

> **Beta.** Names may still change before 0.1.0. [Report a problem](https://github.com/winuihub/winonweb/issues)

## Install

```sh
npm install @winonweb/vue @winonweb/tokens
```

```vue
<script setup>
import { ref } from 'vue';
import '@winonweb/tokens/index.css'; // once, in the app
import { Button, TextBox } from '@winonweb/vue';

const name = ref('');
const save = () => alert(name.value);
</script>

<template>
  <TextBox v-model="name" header="Name" />
  <Button appearance="accent" :disabled="!name" @click="save">Save</Button>
</template>
```

That is all the setup there is: no plugin, and no `isCustomElement`. A build includes only the controls that you
import.

**Nuxt:** put the tokens in `nuxt.config.ts`: `css: ['@winonweb/tokens/index.css']`.

## Controls

- **Basic input:** `Button`, `CheckBox`, `ComboBox`, `DropDownButton`, `HyperlinkButton`, `RadioButton` and
  `RadioButtons`, `RatingControl`, `Slider`, `SplitButton`, `ToggleButton`, `ToggleSplitButton`, `ToggleSwitch`
- **Text:** `AutoSuggestBox`, `NumberBox`, `PasswordBox`, `TextBox`
- **Date and time:** `CalendarDatePicker`, `CalendarView`, `DatePicker`, `TimePicker`
- **Navigation:** `BreadcrumbBar`, `NavigationView`, `SelectorBar`, `TabView`
- **Dialogs and flyouts:** `ContentDialog`, `Flyout`, `TeachingTip`
- **Menus and toolbars:** `CommandBar`, `MenuBar`, `MenuFlyout`
- **Collections:** `GridView`, `ListView`, `TableView`, `TreeView`
- **Layout:** `Expander`, `TitleBar`
- **Status and info:** `InfoBadge`, `InfoBar`, `ProgressBar`, `ProgressRing`, `ToolTip`
- **Windows Community Toolkit:** `ContentSizer`, `GridSplitter`, `PropertySizer`, `Segmented`, `SettingsCard`,
  `SettingsExpander`

## What v-model binds

| `v-model` is | on |
| --- | --- |
| the value | TextBox, PasswordBox, AutoSuggestBox, NumberBox, Slider, PropertySizer, RatingControl, ComboBox, RadioButtons, DatePicker, TimePicker, CalendarDatePicker, CalendarView |
| on or off | CheckBox, ToggleSwitch, ToggleButton, ToggleSplitButton, AppBarToggleButton, MenuFlyoutItem |
| the selected index | ListView, GridView, TabView, SelectorBar, Segmented |
| the selected item | TableView |

| Open or closed | on |
| --- | --- |
| `v-model:open` | ContentDialog, InfoBar, Flyout, MenuFlyout, TeachingTip, ToolTip, CommandBar, ComboBox, AutoSuggestBox, DatePicker, TimePicker, CalendarDatePicker |
| `v-model:expanded` | Expander, SettingsExpander |
| `v-model:pane-open` | NavigationView |

## Using them

**Events** are `@change`, `@selection-changed`, `@closed`. They get the DOM event, and its `detail` has anything
more.

**Slots** are Vue's: `<template #icon>`, `<template #header>`.

**A dialog** opens with `v-model:open`, or with its method, which waits for the answer:

```vue
<script setup>
import { ref } from 'vue';
import { Button, ContentDialog } from '@winonweb/vue';

const dialog = ref();
const ask = async () => {
  const answer = await dialog.value.$el.show();
  if (answer === 'primary') console.log('deleted');
};
</script>

<template>
  <Button @click="ask">Delete</Button>
  <ContentDialog ref="dialog" heading="Delete this file?" primary-button-text="Delete" close-button-text="Cancel">
    You cannot undo this.
  </ContentDialog>
</template>
```

`$el` of a template ref is always the element itself, with its properties and methods.

**Theme.** It follows the system. `<html data-win-theme="dark">` sets it, and high contrast works by itself. For
your own accent color: `import { applyAccent } from '@winonweb/tokens/accent'`, then `applyAccent('#e81123')`.
`@winonweb/tokens/theme` [remembers light or dark](https://www.npmjs.com/package/@winonweb/tokens#let-people-choose)
for the next visit, and CSS with WinUI's names, such as `--win-button-background-pointer-over`,
[restyles a control](https://winuihub.com/winonweb/#/restyling).

**Icons.** `<AppBarButton icon="&#xE74E;" label="Save" />` takes a character of WinUI's icon font.
[Which ones work outside Windows](https://github.com/winuihub/winonweb/blob/main/packages/components/README.md#icons)

**Server rendering.** Pages can be rendered on a server. The controls get their looks in the browser.

## With a coding agent

Coding agents guess at names that they have not learned yet. The package has guides for them, for exactly this version:
setup, the shell of an app, forms, lists, styling, testing, and each control. Put this in your `AGENTS.md` or `CLAUDE.md`:

```md
Before using WinOnWeb controls, read node_modules/@winonweb/vue/guides/README.md.
```

Or install the [plugin `winonweb`](https://github.com/winuihub/winonweb#with-a-coding-agent), for Claude Code, Copilot and Codex.

## More

- [Changelog](https://github.com/winuihub/winonweb/blob/main/CHANGELOG.md) and
  [what comes next](https://github.com/winuihub/winonweb/blob/main/todo.md)
- [How close it is to WinUI](https://github.com/winuihub/winonweb/blob/main/docs/fidelity.md)
- For [React](https://www.npmjs.com/package/@winonweb/react), or for
  [Angular, Svelte and plain HTML](https://www.npmjs.com/package/@winonweb/components)

MIT license. Not affiliated with Microsoft.
