# Building an app with @winonweb/vue

For version {{version}}, which is the one that is installed. These guides come with the package, so they always match it.

| Read | For |
| --- | --- |
| this page | setup, and what is the same for every control |
| [app-shell.md](app-shell.md) | the window: navigation with a router, page transitions, theme, title bar, settings |
| [forms.md](forms.md) | fields, errors, a form in a dialog |
| [data.md](data.md) | lists and tables, with loading, empty and error states, and their limits |
| [styling.md](styling.md) | colors, type, spacing, icons, an accent color |
| [testing.md](testing.md) | how to find controls in tests, and what to check |
| [controls/](#the-controls) | one short guide for each control: read it before you use the control |

**Take names from these guides, not from memory.** They look like WinUI's and like HTML's, but are not always either. Vue
passes a property that a control does not have on to the page, without a word. `vue-tsc` finds most of them: run it often.

## Setup

```sh
npm install @winonweb/vue @winonweb/tokens
```

Import `@winonweb/tokens/index.css` once, before your own CSS. There is no plugin and no `isCustomElement`.

- **Vite**: in `src/main.ts`. Take out the CSS of Vite's template (`style.css`): it changes fonts, colors and the width of the page.
- **Nuxt**: `css: ['@winonweb/tokens/index.css']` in `nuxt.config.ts`. The controls get their looks in the browser.

An app fills the window:

```css
html, body, #app { height: 100%; margin: 0; }
```

## What is the same everywhere

- **`v-model` where there is one**: each guide says under "State" what it binds. Others are by name, such as `v-model:open`.
- **Every event gets the DOM event**, not a value. `$event.currentTarget` is the control: `@change="save($event.currentTarget.value)"`.
  `$event.detail` has anything more. Not `$event.target`: that may be a part of it.
- **A control changes by itself** when someone uses it. If you do not take the change over, the control still shows it.
- **On by default is turned off with `="false"`**: `:settings-visible="false"`, `:closable="false"`.
- **Slots** are Vue's: `<template #icon>`. For one that is there only sometimes, put `v-if` on the template.
- **The element** is `$el` of a template ref, with its methods: `dialog.value.$el.show()`. Its type comes from
  `ref<InstanceType<typeof ContentDialog>>()`.
- **Titles are `heading`** on ContentDialog, InfoBar, TeachingTip and TitleBar. `title` is the browser's tooltip.
- **Everything has a name for screen readers**: its text, `header`, `label` or `aria-label`. A button with only an icon needs
  `aria-label`, and a `ToolTip`.
- **Give functions and arrays that are the same between renders** where a control gets them as a property, such as
  `items-source` and `cell-template`: from the script, not written in the template.
- `disabled`, `name`, `required`, `class`, `style`, `id` and `aria-*` work as on any element, so the guides do not list them.

## The controls

{{controls}}
