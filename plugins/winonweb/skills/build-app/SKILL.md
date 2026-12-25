---
name: build-app
description: "Build or extend a real web app with WinOnWeb, the WinUI 3 controls for the web: `@winonweb/react`, `@winonweb/vue`, or `@winonweb/components` (`win-*` elements) with Angular, Svelte or plain HTML. Use when a project has a `@winonweb` package, or when someone wants a web app, installed web app or Electron app that looks and behaves like a Windows 11 app: setup, navigation with a router, forms, lists and tables, theme, styling, tests. Not for a quick mockup in one HTML file, and not for XAML or a native WinUI app."
---

# Build an app with WinOnWeb

WinOnWeb is newer than most training data. Its names look like WinUI's and like HTML's, but are not always either.
**The installed package has guides that match its version. Take every name from them, not from memory.**

## 1. Find the package and its guides

| The project uses | Package | Guides |
| --- | --- | --- |
| React, Next.js | `@winonweb/react` | `node_modules/@winonweb/react/guides/` |
| Vue, Nuxt | `@winonweb/vue` | `node_modules/@winonweb/vue/guides/` |
| Angular, Svelte, HTML, anything else | `@winonweb/components` | `node_modules/@winonweb/components/guides/` |

- **Not installed yet**: add it with `@winonweb/tokens`, with the project's own package manager, both in the same exact
  version (`npm install --save-exact`): names can still change between betas. In a monorepo, that is the package of the app.
- **No framework yet**: use what the user names, or else Vite with React and TypeScript, and say so. TypeScript is worth it here:
  it finds wrong names, which the browser ignores without a word.
- **No `guides` folder**: the version is older than 0.1.0-beta.5. Ask before you update a project that already uses it. Without
  an update, the names are in the package's `.d.ts` files and in `custom-elements.json` of `@winonweb/components`.

**Read the guides' `README.md` first**: setup, what is the same for every control, and the list of all controls. Then, when you get
there:

| Before you | Read |
| --- | --- |
| make the window, the navigation, the theme or a settings page | `app-shell.md` |
| make a form, or a dialog that asks something | `forms.md` |
| show a list, a table, a wait or an error | `data.md` |
| write CSS or choose an icon | `styling.md` |
| write a test, or drive the app in a browser | `testing.md` |
| use a control | `controls/<name>.md`, each time for each control |

Their examples were compiled against this version. Start from them.

## 2. Look before you build

- **An app that exists**: read how it does routing, data, state, forms and tests, and keep to that. WinOnWeb is only the
  controls: it brings no router, no store and no provider. Change one page at a time, so that the app works in between.
- **A prototype** (one HTML file, perhaps with `NOTES.md`): it says what the user agreed to. Keep its screens and words, and make real
  what the notes call pretended. Its `win-*` markup becomes the package's components; do not copy the script.
- **A new app**: decide the few pages, the one main task, and the shape of the window from the table at the end of `app-shell.md`.
  Say what you assumed. Ask only when the answer would change the whole app.

## 3. Build in this order

1. **Setup**, and one Button on the screen in light and dark. If it is plain text, the control is not imported; if it has no
   colors, the tokens' CSS is not.
2. **The shell**: navigation, addresses, theme. Every page has an address, so that a reload and the back button work.
3. **The main task** from start to end, with real data flow.
4. **The states of each page**: loading, empty, error, a form with mistakes in it.
5. The rest, and then the check in section 5.

Never build a look-alike of a control that exists, and never write a `win-*` element or a component that is not in the list. For what is
missing, take what comes closest, or plain HTML with the tokens, and tell the user.

## 4. What goes wrong most

- **Values are read from the control**, `e.currentTarget`: handlers get the event, not the value.
- **An empty NumberBox is `NaN`**, and its number is ready at `change`, not at `input`.
- **A dialog closes when its button is pressed** unless the handler prevents it. Prevent it, save, then close.
- **The heading of a dialog, info bar or title bar is `heading`.** `title` makes a tooltip.
- **The template's own CSS stays in**, and changes fonts, colors and widths. Take it out.
- **Page titles go in the NavigationView's `header`**, not in an `<h1>` below it.
- **Every row of a list is in the page.** Know how many there will be before you choose: `data.md` has the limits.
- **CSS does not reach into a control.** No `!important`, no reaching into `shadowRoot`: a control has names to restyle it, in
  `styling.md`. First ask whether it should look different at all.
- **Icons outside Windows**: only the ones in `styling.md` show there. Use an SVG for any other.
- **Hover and focus of your own elements** need tokens too, or they are gone in dark or in high contrast.

## 5. Check it

1. The type check and the build, without errors. For HTML, Svelte and Angular also run this in the app's folder: it finds
   elements, attributes, slots and events that do not exist.

   ```sh
   node <this skill's folder>/scripts/check.mjs index.html src
   ```
2. **In a real browser**, if you have one: every page in light and dark, at 1200, 800 and 500 wide. Look for text that is cut
   off, things that touch, and a scrollbar across. The console has to be empty.
3. **The main task with the keyboard alone.** After a dialog closes, or an item is deleted, the focus is somewhere sensible.
4. **High contrast** (`forced-colors: active`): everything that says something still shows.
5. **Reload** on each page, and go back: the right item is selected.

Tests of components with controls need a browser: jsdom cannot run them. `testing.md` says how to find each control.

## 6. Tell the user

In a few lines: how to start it, what works, what you assumed, what you could not check, and what WinOnWeb does not have that the
app needs. It is a beta: say so if this app is going to production.
