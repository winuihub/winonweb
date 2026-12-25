# The shell of an app

For WinOnWeb {{version}}. The example has no framework and keeps the page in the address after `#`. With a router, its path takes
that place.

## Navigation

- The address decides what is selected, also for a page below an item's own. So the back button and a reload work.
- `iteminvoked` navigates. It fires only when a person presses an item, while `selectionchanged` also fires when your script
  selects one, such as after the back button.
- `value` of an item is free for its path.
- The page's title goes in the view's `header`, not in an `<h1>` of the page: in a narrow window that would be under the menu button.
- Use your own settings item in the slot `footer-menu`, with `no-settings`: it is selected like the others.
- The items are buttons, not links: they do not open in a new tab. Where that matters, put links on the pages too.

```html
<win-navigation-view style="height: 100%" label="Pages" pane-title="Workshop" no-settings>
  <win-navigation-view-item slot="menu" icon="&#xE8FD;" value="/">Orders</win-navigation-view-item>
  <win-navigation-view-item slot="menu" icon="&#xE77B;" value="/customers">Customers</win-navigation-view-item>
  <win-navigation-view-item slot="footer-menu" icon="&#xE713;" value="/settings">Settings</win-navigation-view-item>
  <div id="page" style="overflow: clip; padding: 16px 56px 24px"></div>
</win-navigation-view>
```

```js
import '@winonweb/tokens/index.css';
import '@winonweb/components/navigation-view.js';
import { pageTransition } from '@winonweb/tokens/motion';
import { customers, orders, settings } from './pages.js';

// Each page gives a new element, and may need time for it.
const pages = {
  '/': { title: 'Orders', make: orders },
  '/customers': { title: 'Customers', make: customers },
  '/settings': { title: 'Settings', make: settings },
};
const view = document.querySelector('win-navigation-view');
const place = document.querySelector('#page');

function show() {
  const path = location.hash.slice(1) || '/';
  const page = pages[path] ?? pages['/'];
  view.header = page.title;
  view.backEnabled = path !== '/';
  for (const item of view.querySelectorAll('win-navigation-view-item')) {
    item.selected = path === item.value || (item.value !== '/' && path.startsWith(`${item.value}/`));
  }
  place.replaceChildren(page.make());
}

view.addEventListener('iteminvoked', (e) => (location.hash = e.detail.item.value));
view.addEventListener('backrequested', () => history.back());
window.addEventListener('hashchange', () => pageTransition(place, show));
show();
```

From a list to one of its items, the transition is `pageTransition(place, show, { transition: 'drill-in' })`.

## Theme

It follows the system. To let people choose, two things are needed. In the `<head>`, before anything else, so that the choice is
there from the first moment:

```html
<script>
  try {
    const theme = localStorage.getItem('win-theme');
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.winTheme = theme;
  } catch {}
</script>
```

And the setting:

```html
<win-settings-card icon="&#xE790;" header="App theme">
  <win-combo-box id="theme" aria-label="App theme">
    <win-combo-box-item value="light">Light</win-combo-box-item>
    <win-combo-box-item value="dark">Dark</win-combo-box-item>
    <win-combo-box-item value="system">Use system setting</win-combo-box-item>
  </win-combo-box>
</win-settings-card>
```

```js
import '@winonweb/components/combo-box.js';
import '@winonweb/components/settings-card.js';
import { applyTheme, savedTheme } from '@winonweb/tokens/theme';

const theme = document.querySelector('#theme');
theme.value = savedTheme();
theme.addEventListener('change', () => applyTheme(theme.value)); // It remembers it too.
```

A settings page is a column of `win-settings-card` and `win-settings-expander`, 4px apart. A setting works at once: no Save button.

## A window of its own

For an installed web app or Electron, `win-title-bar` goes above the navigation view, in a column:

```html
<div style="height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr)">
  <win-title-bar heading="Workshop" pane-toggle-button-visible></win-title-bar>
  <win-navigation-view label="Pages" no-pane-toggle back-button="collapsed"></win-navigation-view>
</div>
```

```js
import '@winonweb/components/navigation-view.js';
import '@winonweb/components/title-bar.js';

const view = document.querySelector('win-navigation-view');
document.querySelector('win-title-bar').addEventListener('panetogglerequested', () => (view.paneOpen = !view.paneOpen));
```

- **Installed web app**: `"display": "standalone"` and `"display_override": ["window-controls-overlay"]` in the manifest.
- **Electron**: `titleBarStyle: 'hidden'` and `titleBarOverlay: true` for the window.

The bar then keeps clear of the window's own buttons, and drags the window.

## Which shape

| The app is | Shape |
| --- | --- |
| a few sections | a navigation view, as above |
| documents that people open and close | `win-tab-view` over the whole window |
| one job on one screen | no navigation, one column |
| a list beside the details of what is selected | `win-list-view` and the details, with a `win-grid-splitter` between them |
