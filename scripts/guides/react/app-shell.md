# The shell of an app, in React

For WinOnWeb {{version}}. The example uses React Router (7 or 8); another router works the same way.

## Navigation

- The address decides what is selected: `selected` comes from the path, also for a page below an item's own.
- `onItemInvoked` navigates. It fires only when a person presses an item, while `onSelectionChanged` also fires when your
  code selects one, such as after the browser's back button.
- `value` of an item is free for its path.
- The page's title goes in the view's `header`, not in an `<h1>` of the page: in a narrow window that would be under the menu button.
- Use your own settings item in the slot `footer-menu`, with `settingsVisible={false}`: it gets its `selected` like the others.
- The items are buttons, not links: they do not open in a new tab. Where that matters, put links on the pages too.

```tsx
import { useRef } from 'react';
import { Outlet, useLocation, useMatches, useNavigate } from 'react-router';
import { pageTransition } from '@winonweb/tokens/motion';
import { NavigationView, NavigationViewItem } from '@winonweb/react';

const PAGES = [
  { path: '/', label: 'Orders', icon: '\uE8FD', slot: 'menu' },
  { path: '/customers', label: 'Customers', icon: '\uE77B', slot: 'menu' },
  { path: '/settings', label: 'Settings', icon: '\uE713', slot: 'footer-menu' },
];

export function Shell() {
  const page = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Each route has `handle: { title: 'Orders' }`.
  const title = (useMatches().at(-1)?.handle as { title: string } | undefined)?.title;
  const here = (path: string) => pathname === path || (path !== '/' && pathname.startsWith(`${path}/`));

  const go = (path: string) => {
    if (path === pathname) return;
    // `flushSync`, so that the new page is there when the transition brings it in.
    void pageTransition(page.current!, () => navigate(path, { flushSync: true }));
  };

  return (
    <NavigationView
      style={{ height: '100%' }}
      label="Pages"
      paneTitle="Workshop"
      header={title}
      settingsVisible={false}
      backEnabled={pathname !== '/'}
      onBackRequested={() => navigate(-1)}
      onItemInvoked={(e) => go(e.detail.item.value!)}
    >
      {PAGES.map(({ path, label, icon, slot }) => (
        <NavigationViewItem key={path} slot={slot} icon={icon} value={path} selected={here(path)}>
          {label}
        </NavigationViewItem>
      ))}
      <div ref={page} style={{ overflow: 'clip', padding: '16px 56px 24px' }}>
        <Outlet />
      </div>
    </NavigationView>
  );
}
```

The routes are children of one route with `element: <Shell />`. Take `RouterProvider` from `react-router/dom`, not from
`react-router`: only that one knows `flushSync`. Without a router, keep the page in state and use
`pageTransition(page.current, () => flushSync(() => setPage(next)))`, with `flushSync` of `react-dom`.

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

In Next.js, in `app/layout.tsx`: `<script dangerouslySetInnerHTML={{ __html: themeScript() }} />`, with
`suppressHydrationWarning` on `<html>`, and `themeScript` of `@winonweb/tokens/theme`.

And the setting:

```tsx
import { useState } from 'react';
import { applyTheme, savedTheme, type Theme } from '@winonweb/tokens/theme';
import { ComboBox, ComboBoxItem, SettingsCard } from '@winonweb/react';

export function ThemeSetting() {
  const [theme, setTheme] = useState<Theme>(savedTheme);
  return (
    <SettingsCard icon={'\uE790'} header="App theme">
      <ComboBox
        aria-label="App theme"
        value={theme}
        onChange={(e) => {
          const next = e.currentTarget.value as Theme;
          setTheme(next);
          applyTheme(next); // It remembers it too.
        }}
      >
        <ComboBoxItem value="light">Light</ComboBoxItem>
        <ComboBoxItem value="dark">Dark</ComboBoxItem>
        <ComboBoxItem value="system">Use system setting</ComboBoxItem>
      </ComboBox>
    </SettingsCard>
  );
}
```

A settings page is a column of `SettingsCard` and `SettingsExpander`, 4px apart. A setting works at once: no Save button.

## A window of its own

For an installed web app or Electron, `TitleBar` goes above the NavigationView, in a column:

```tsx
import { NavigationView, TitleBar, type WinNavigationView } from '@winonweb/react';
import { useRef, type ReactNode } from 'react';

export function AppWindow({ children }: { children: ReactNode }) {
  const view = useRef<WinNavigationView>(null);
  return (
    <div style={{ height: '100%', display: 'grid', gridTemplateRows: 'auto minmax(0, 1fr)' }}>
      <TitleBar
        heading="Workshop"
        paneToggleButtonVisible
        onPaneToggleRequested={() => {
          view.current!.paneOpen = !view.current!.paneOpen;
        }}
      />
      <NavigationView ref={view} label="Pages" paneToggleVisible={false} backButton="collapsed">
        {children}
      </NavigationView>
    </div>
  );
}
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
