# Building an app with @winonweb/components

For version {{version}}, which is the one that is installed. These guides come with the package, so they always match it. They
are for HTML with your own scripts, Angular, Svelte and other frameworks. For React and Vue there are `@winonweb/react` and
`@winonweb/vue`, with guides of their own: use those there.

| Read | For |
| --- | --- |
| this page | setup, and what is the same for every control |
| [app-shell.md](app-shell.md) | the window: navigation, page transitions, theme, title bar, settings |
| [forms.md](forms.md) | fields, errors, a form in a dialog |
| [data.md](data.md) | lists and tables, with loading, empty and error states, and their limits |
| [styling.md](styling.md) | colors, type, spacing, icons, an accent color |
| [testing.md](testing.md) | how to find controls in tests, and what to check |
| [controls/](#the-controls) | one short guide for each control: read it before you use the control |

**Take names from these guides, not from memory.** They look like WinUI's and like HTML's, but are not always either. The
browser says nothing about a wrong attribute or event: it just does not work. `custom-elements.json` in the package has every name.

## Setup

```sh
npm install @winonweb/components @winonweb/tokens
```

```js
import '@winonweb/tokens/index.css'; // Once, before your own CSS.
import '@winonweb/components/button.js'; // Each control that you use.
import '@winonweb/components/text-box.js';
```

- Each guide has the import of its control. One that is not imported shows as plain text, without an error.
- Take out the CSS of a Vite template: it changes fonts, colors and the width of the page.
- An app fills the window: `html, body { height: 100%; margin: 0; }`, and the same for the element your framework draws in.
- **Angular**: `schemas: [CUSTOM_ELEMENTS_SCHEMA]` on each component that uses controls, and `@import '@winonweb/tokens/index.css';` in
  `styles.css`. For its forms you need the directive `WinControl`: copy it from [the package's README](../README.md#angular).

## What is the same everywhere

- **Events are lowercase**, without dashes: `selectionchanged`, `primarybuttonclick`. Read from `e.currentTarget`, which is the
  control; `e.detail` has anything more. Not `e.target`: that may be a part of it.
- **In TypeScript** the event of `addEventListener` is a plain `Event`. For `detail`, use the type that the control's guide names, from
  the control's own file: `import type { TreeViewItemDetail } from '@winonweb/components/tree-view.js'`, then
  `(e as CustomEvent<TreeViewItemDetail>).detail.item`.
- **An attribute that is yes or no is on when it is there.** `disabled="false"` is still disabled. What is on by
  default has an attribute that turns it off, such as `no-close`.
- **Properties are the names in camelCase**: `selected-index` is `selectedIndex`. What is on by default has its plain name:
  `bar.closable = false`. Arrays, objects and functions are only properties.
- **A control changes by itself** when someone uses it. Your script hears of it, and does not need to set it back.
- **Setting a property from a script fires no `input` or `change`**, as for HTML's own inputs. `selectionchanged` does fire.
- **Titles are `heading`** on ContentDialog, InfoBar, TeachingTip and TitleBar. `title` is the browser's tooltip.
- **Everything has a name for screen readers**: its text, `header`, `label` or `aria-label`. A button with only an icon needs
  `aria-label`, and a `<win-tooltip>`.
- **Put data in as text, not as HTML**: `item.textContent = name`. What people typed can have `<` in it.
- `disabled`, `name`, `required`, `class`, `style`, `id` and `aria-*` work as on any element, so the guides do not list them.

In a framework's template, use its way to write a property and an event:

| | Property | Event |
| --- | --- | --- |
| Angular | `[checked]="on()"` | `(change)="on.set($any($event.currentTarget).checked)"` |
| Svelte 5 | `checked={on}`, in camelCase | `onchange={(e) => (on = e.currentTarget.checked)}` |

## The controls

{{controls}}
