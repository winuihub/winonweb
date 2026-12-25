# The shell of an app, in Vue

For WinOnWeb {{version}}. The example uses Vue Router; Nuxt's pages work the same way, with `<NuxtPage />` and `navigateTo`.

## Navigation

- The address decides what is selected: `selected` comes from the path, also for a page below an item's own.
- `@item-invoked` navigates. It fires only when a person presses an item, while `@selection-changed` also fires when your
  code selects one, such as after the browser's back button.
- `value` of an item is free for its path.
- The page's title goes in the view's `header`, not in an `<h1>` of the page: in a narrow window that would be under the menu button.
- Use your own settings item in the slot `footer-menu`, with `:settings-visible="false"`: it gets its `selected` like the others.
- The items are buttons, not links: they do not open in a new tab. Where that matters, put links on the pages too.

```vue
<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { RouterView, useRoute, useRouter } from 'vue-router';
import { pageTransition } from '@winonweb/tokens/motion';
import { NavigationView, NavigationViewItem } from '@winonweb/vue';

const PAGES = [
  { path: '/', label: 'Orders', icon: '\uE8FD' },
  { path: '/customers', label: 'Customers', icon: '\uE77B' },
];
const route = useRoute();
const router = useRouter();
const page = ref<HTMLElement>();

const here = (path: string) => route.path === path || (path !== '/' && route.path.startsWith(`${path}/`));
const go = (path: string) => {
  if (path === route.path) return;
  void pageTransition(page.value!, async () => {
    await router.push(path);
    await nextTick(); // The new page is there now.
  });
};
</script>

<template>
  <!-- Each route has `meta: { title: 'Orders' }`. -->
  <NavigationView
    style="height: 100%"
    label="Pages"
    pane-title="Workshop"
    :header="route.meta.title as string"
    :settings-visible="false"
    :back-enabled="route.path !== '/'"
    @back-requested="router.back()"
    @item-invoked="go($event.detail.item.value!)"
  >
    <template #menu>
      <NavigationViewItem v-for="p in PAGES" :key="p.path" :icon="p.icon" :value="p.path" :selected="here(p.path)">{{ p.label }}</NavigationViewItem>
    </template>
    <template #footer-menu>
      <NavigationViewItem icon="&#xE713;" value="/settings" :selected="here('/settings')">Settings</NavigationViewItem>
    </template>
    <div ref="page" style="overflow: clip; padding: 16px 56px 24px">
      <RouterView />
    </div>
  </NavigationView>
</template>
```

Without a router, keep the page in a ref and use `pageTransition(page.value, () => { current.value = next; return nextTick(); })`.

From a list to one of its items, the transition is `pageTransition(element, update, { transition: 'drill-in' })`.

## Theme

It follows the system. To let people choose, two things are needed. In the `<head>` of `index.html`, before anything else, so
that the choice is there from the first moment:

```html
<script>
  try {
    const theme = localStorage.getItem('win-theme');
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.winTheme = theme;
  } catch {}
</script>
```

In Nuxt: `useHead({ script: [{ innerHTML: themeScript() }] })`, with `themeScript` of `@winonweb/tokens/theme`.

And the setting:

```vue
<script setup lang="ts">
import { ref, watch } from 'vue';
import { applyTheme, savedTheme } from '@winonweb/tokens/theme';
import { ComboBox, ComboBoxItem, SettingsCard } from '@winonweb/vue';

const theme = ref(savedTheme());
watch(theme, (value) => applyTheme(value)); // It remembers it too.
</script>

<template>
  <SettingsCard icon="&#xE790;" header="App theme">
    <ComboBox v-model="theme" aria-label="App theme">
      <ComboBoxItem value="light">Light</ComboBoxItem>
      <ComboBoxItem value="dark">Dark</ComboBoxItem>
      <ComboBoxItem value="system">Use system setting</ComboBoxItem>
    </ComboBox>
  </SettingsCard>
</template>
```

A settings page is a column of `SettingsCard` and `SettingsExpander`, 4px apart. A setting works at once: no Save button.

## A window of its own

For an installed web app or Electron, `TitleBar` goes above the NavigationView, in a column:

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { NavigationView, TitleBar } from '@winonweb/vue';

const paneOpen = ref(true);
</script>

<template>
  <div style="height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr)">
    <TitleBar heading="Workshop" pane-toggle-button-visible @pane-toggle-requested="paneOpen = !paneOpen" />
    <NavigationView v-model:pane-open="paneOpen" label="Pages" :pane-toggle-visible="false" back-button="collapsed">
      <slot />
    </NavigationView>
  </div>
</template>
```

- **Installed web app**: `"display": "standalone"` and `"display_override": ["window-controls-overlay"]` in the manifest.
- **Electron**: `titleBarStyle: 'hidden'` and `titleBarOverlay: true` for the window.

The bar then keeps clear of the window's own buttons, and drags the window.

## Which shape

| The app is | Shape |
| --- | --- |
| a few sections | `NavigationView`, as above |
| documents that people open and close | `TabView` over the whole window |
| one job on one screen | no navigation, one column |
| a list beside the details of what is selected | `ListView` and the details, with a `GridSplitter` between them |
