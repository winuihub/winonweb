# Testing

For WinOnWeb {{version}}.

## Use a real browser

jsdom and happy-dom do not have what the controls are made of: form-associated elements, `showModal()`,
`ResizeObserver`, layout. Tests of anything with a control in it run in a browser: Playwright, or Vitest's browser mode
(`@vitest/browser-playwright`). Keep jsdom for code without controls.

## Finding a control in Playwright

Playwright looks through shadow roots by itself. But `getByRole` reads roles from the markup, and most controls tell
theirs to the browser directly. Screen readers get them all; `getByRole` finds only some:

| Find it by | Controls |
| --- | --- |
| `getByRole` or `getByLabel` with its header | TextBox, PasswordBox, NumberBox, AutoSuggestBox, ComboBox |
| `getByRole` | tabs of a TabView, items of a NavigationView (`button`), rows and column headers of a TableView, an Expander, a DropDownButton |
| its element and text | everything else: `page.locator('win-button', { hasText: 'Save' })`, also for `win-app-bar-button`, `win-checkbox`, `win-list-view-item`, `win-menu-flyout-item`, `win-combo-box-item` |

- The buttons of a dialog are in it: `page.locator('win-content-dialog').locator('win-button', { hasText: 'Add' })`. The page's
  own content is not inside `getByRole('dialog')`, so look for that from `page` or from `win-content-dialog`.
- An InfoBar says its text a second time for screen readers: use `getByText(text, { exact: true })`.
- `fill()` works on the text boxes. On a ComboBox click it, then the item.
- Read the state from the element: `await box.evaluate((e) => e.value)`, `.checked`, `.selectedIndex`, `.open`.

```ts
await page.locator('win-app-bar-button', { hasText: 'Add' }).click();
await page.getByRole('textbox', { name: 'Customer' }).fill('Zoe Adams');
await page.locator('win-content-dialog').locator('win-button', { hasText: 'Add' }).click();
await expect(page.getByRole('row', { name: 'Zoe Adams' })).toBeVisible();
```

## What to look at

- **Light, dark, high contrast**: `page.emulateMedia({ colorScheme: 'dark' })`, then `{ forcedColors: 'active' }`. A color
  that is not a token shows here.
- **Widths**: 1200, 800 and 500. The pane of a NavigationView is open, a strip of icons, and a menu button.
- **Keyboard alone** for the main task: Tab, arrows, Enter, Escape. The focus has to be somewhere sensible after a dialog
  closes and after an item is deleted.
- **Accessibility**: `@axe-core/playwright` on every page, also with a dialog open. Its rule `label-content-name-mismatch`
  can be wrong about the items of a TreeView or a MenuBar that have other items in them.
- **The console** is empty.
