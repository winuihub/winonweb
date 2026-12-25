# Building an app with @winonweb/react

For version {{version}}, which is the one that is installed. These guides come with the package, so they always match it.

| Read | For |
| --- | --- |
| this page | setup, and what is the same for every control |
| [app-shell.md](app-shell.md) | the window: navigation with a router, page transitions, theme, title bar, settings |
| [forms.md](forms.md) | fields, errors, a form in a dialog, form libraries |
| [data.md](data.md) | lists and tables, with loading, empty and error states, and their limits |
| [styling.md](styling.md) | colors, type, spacing, icons, an accent color |
| [testing.md](testing.md) | how to find controls in tests, and what to check |
| [controls/](#the-controls) | one short guide for each control: read it before you use the control |

**Take names from these guides, not from memory.** They look like WinUI's and like HTML's, but are not always either. In
TypeScript a wrong one is an error, so run the type check often.

## Setup

```sh
npm install @winonweb/react @winonweb/tokens
```

Import `@winonweb/tokens/index.css` once, before your own CSS. There is no provider and no theme object.

- **Vite**: in `src/main.tsx`. Take out the CSS of Vite's template (`index.css`, `App.css`): it changes fonts, colors and the
  width of the page.
- **Next.js**: in `app/layout.tsx`. A component with a handler or state needs `'use client'`; the controls themselves can be
  in a server component. They get their looks in the browser.

An app fills the window:

```css
html, body, #root { height: 100%; margin: 0; }
```

## What is the same everywhere

- **Every event gets the DOM event**, not a value. `e.currentTarget` is the control, so read from there:
  `onChange={(e) => setOn(e.currentTarget.checked)}`. `e.detail` has anything more. Not `e.target`: that may be a part of it.
- **A control changes by itself** when someone uses it. Keep your state the same in the handler that its guide names under
  "State". If a handler ignores the change, the control still shows it. To put it back, set the property on the element.
- **`undefined` puts back the default.** `value={undefined}` is not "leave it alone".
- **On by default is turned off with `={false}`**: `settingsVisible={false}`, `closable={false}`.
- **Slots** are children with a `slot`: `<Button><MyIcon slot="icon" />Save</Button>`. `MyIcon` has to pass `slot` on to its element.
- **`ref` is the element**, with its methods: `useRef<WinContentDialog>(null)`. All types are exported by `@winonweb/react`.
- **Titles are `heading`** on ContentDialog, InfoBar, TeachingTip and TitleBar. `title` is the browser's tooltip.
- **Everything has a name for screen readers**: its text, `header`, `label` or `aria-label`. A button with only an icon needs
  `aria-label`, and a `ToolTip`.
- **Keep functions and arrays the same between renders** where a control gets them as a property, such as `itemsSource` and
  `cellTemplate`: outside the component, or with `useMemo`. A new one makes the control draw everything again.
- `disabled`, `name`, `required`, `className`, `style`, `id` and `aria-*` work as on any element, so the guides do not list them.

## The controls

{{controls}}
