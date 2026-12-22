# @winonweb/vue

WinOnWeb's controls as Vue 3 components, with the names that XAML uses, `v-model` and slots. They look
and behave as WinUI 3's do. For Vue 3.4 and later, in JavaScript or TypeScript.

Every control, with live examples, code and API: [the gallery](https://winuihub.com/winonweb/).

Not affiliated with Microsoft.

```sh
npm install @winonweb/vue @winonweb/tokens
```

```vue
<script setup>
import { ref } from 'vue';
import '@winonweb/tokens/index.css'; // once, in the app
import { Button, TextBox } from '@winonweb/vue';

const name = ref('');
</script>

<template>
  <TextBox v-model="name" header="Name" />
  <Button appearance="accent" :disabled="!name" @click="save(name)">Save</Button>
</template>
```

A build includes only the controls that you import. `compilerOptions.isCustomElement` is not needed.

- **Properties** have the names of the element's: `selected-index`, `pane-display-mode`.
- **Events** are `@selection-changed`, `@item-click`, `@closed`. They get the DOM event, and its
  `detail` has what the event says.
- **Slots** are Vue's: `<template #header>`, `<template #icon>`.
- **The element** is `$el` of a template ref, with its methods: `await dialog.value.$el.show()`.
- **Servers.** A page can be rendered on a server. A control takes its looks and its properties in the
  browser.
- **Nuxt** needs no setup. The tokens go in `nuxt.config.ts`: `css: ['@winonweb/tokens/index.css']`.

| `v-model` binds | of |
| --- | --- |
| `value` | TextBox, PasswordBox, AutoSuggestBox, NumberBox, Slider, ComboBox, RadioButtons |
| `checked` | CheckBox, ToggleSwitch, ToggleButton, ToggleSplitButton, MenuFlyoutItem |
| `selectedIndex` | ListView, TabView, SelectorBar, Segmented |

| With a name | of |
| --- | --- |
| `v-model:open` | ContentDialog, InfoBar, Flyout, MenuFlyout, TeachingTip, ToolTip, ComboBox, AutoSuggestBox |
| `v-model:expanded` | Expander, SettingsExpander |
| `v-model:pane-open` | NavigationView |

The names are those of the elements without `win-`, as XAML writes them: `CheckBox`, `ToolTip`, and
`RadioButtons` for `win-radio-group`.

The components are made from the elements' own description by `scripts/build.mjs`. A new control
appears by itself, and what `v-model` binds is in `scripts/lib/controls.mjs` of the repo.
