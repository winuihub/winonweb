# @winonweb/components

**WinUI 3 controls as web components.** Buttons, dialogs, navigation, pickers and more that look and behave like
the ones in Windows 11 apps, for plain HTML, Angular, Svelte and any other framework.

[![A settings page made with WinOnWeb](https://raw.githubusercontent.com/winuihub/winonweb/main/docs/images/winonweb-light.png)](https://winuihub.com/winonweb/)

**[Try every control in the gallery](https://winuihub.com/winonweb/)**, with code to copy and the API.

**For React or Vue**, use [`@winonweb/react`](https://www.npmjs.com/package/@winonweb/react) or
[`@winonweb/vue`](https://www.npmjs.com/package/@winonweb/vue): the same controls as components of the framework.

> **Beta.** Names may still change before 0.1.0. [Report a problem](https://github.com/winuihub/winonweb/issues)

## Install

```sh
npm install @winonweb/components @winonweb/tokens
```

```js
import '@winonweb/tokens/index.css'; // once, in the app
import '@winonweb/components/button.js';
import '@winonweb/components/toggle-switch.js';

document.querySelector('win-toggle-switch').addEventListener('change', (e) => {
  console.log(e.currentTarget.checked);
});
```

```html
<win-toggle-switch header="Wi-Fi"></win-toggle-switch>
<win-button appearance="accent">Save</win-button>
```

Import each control that you use, and a build has only those. `import '@winonweb/components'` brings all of them.

## Without a build

Every control in one script, and the tokens in one stylesheet:

```html
<link rel="stylesheet" href="https://cdn.winuihub.com/winonweb/beta/winonweb.css" />
<script type="module" src="https://cdn.winuihub.com/winonweb/beta/winonweb.js"></script>

<win-button appearance="accent">Save</win-button>
```

For a page that should not change by itself, write the exact version in place of `beta`: `0.1.0-beta.5`.
jsDelivr and unpkg have the same files, and you can copy the folder `dist/cdn` to a server of your own.

## Using the controls

- **Properties** are attributes too, where they are text, numbers or yes and no: `selected-index="1"`.
- **Events** are DOM events in lowercase: `selectionchanged`, `itemclick`. `event.detail` has what they say.
- **Methods** are on the element: `await dialog.show()` opens a dialog and waits for the answer.
- **Slots** take other content: `<svg slot="icon">`.
- **Forms**: the input controls have `name` and `value`, take part in validation, and are reset with
  their form.
- **Theme**: it follows the system. `<html data-win-theme="dark">` sets it. High contrast works by itself.
  [`@winonweb/tokens/theme`](https://www.npmjs.com/package/@winonweb/tokens#let-people-choose) remembers what someone chose.
- **Motion.** The items of a ListView move when others are added or removed. Pages change the way WinUI navigates with
  [`pageTransition()`](https://www.npmjs.com/package/@winonweb/tokens#page-transitions) of `@winonweb/tokens/motion`.
- **Types**: `document.querySelector('win-button')` is a `WinButton`.
- `custom-elements.json` describes every property, event, slot, CSS part and CSS property, for editors and tools.

## Restyling a control

WinUI's lightweight styling, with WinUI's names: `ButtonBackgroundPointerOver` is `--win-button-background-pointer-over`.
Set them on one control, on a part of the page, or on `:root` for the whole app:

```css
.danger {
  --win-button-foreground: var(--win-system-fill-color-critical);
  --win-button-foreground-pointer-over: var(--win-system-fill-color-critical);
  --win-button-foreground-pressed: var(--win-system-fill-color-critical);
}
```

As in WinUI, each state has its own: the color at rest does not change the one under the pointer. For a color per theme
use `light-dark(#fff, #000)`. High contrast keeps the colors of the system.

Every control has such names. Its API page in [the gallery](https://winuihub.com/winonweb/#/restyling) lists them, and
so does `custom-elements.json`. For what no name covers there is `::part()`.

## Controls

Each file is imported as `@winonweb/components/button.js`. The gallery has every property, event and slot.

| File | Elements |
| --- | --- |
| `auto-suggest-box.js` | `<win-auto-suggest-box>`, `<win-auto-suggest-box-item>` |
| `breadcrumb-bar.js` | `<win-breadcrumb-bar>`, `<win-breadcrumb-bar-item>` |
| `button.js` | `<win-button>` |
| `checkbox.js` | `<win-checkbox>` |
| `command-bar.js` | `<win-command-bar>`, `<win-app-bar-button>`, `<win-app-bar-toggle-button>`, `<win-app-bar-separator>` |
| `combo-box.js` | `<win-combo-box>`, `<win-combo-box-item>` |
| `content-dialog.js` | `<win-content-dialog>` |
| `content-sizer.js` | `<win-content-sizer>` |
| `calendar-date-picker.js` | `<win-calendar-date-picker>` |
| `calendar-view.js` | `<win-calendar-view>` |
| `date-picker.js` | `<win-date-picker>` |
| `drop-down-button.js` | `<win-drop-down-button>` |
| `expander.js` | `<win-expander>` |
| `flyout.js` | `<win-flyout>` |
| `grid-splitter.js` | `<win-grid-splitter>` |
| `grid-view.js` | `<win-grid-view>`, `<win-grid-view-group>`, `<win-grid-view-item>` |
| `hyperlink-button.js` | `<win-hyperlink-button>` |
| `info-badge.js` | `<win-info-badge>` |
| `info-bar.js` | `<win-info-bar>` |
| `list-view.js` | `<win-list-view>`, `<win-list-view-group>`, `<win-list-view-item>` |
| `menu-bar.js` | `<win-menu-bar>`, `<win-menu-bar-item>` |
| `menu-flyout.js` | `<win-menu-flyout>`, `<win-menu-flyout-item>`, `<win-menu-flyout-separator>`, `<win-menu-flyout-sub-item>` |
| `navigation-view.js` | `<win-navigation-view>`, `<win-navigation-view-item>`, `<win-navigation-view-item-header>`, `<win-navigation-view-item-separator>` |
| `number-box.js` | `<win-number-box>` |
| `password-box.js` | `<win-password-box>` |
| `progress-bar.js` | `<win-progress-bar>` |
| `progress-ring.js` | `<win-progress-ring>` |
| `property-sizer.js` | `<win-property-sizer>` |
| `radio-button.js` | `<win-radio-button>`, `<win-radio-group>` |
| `rating-control.js` | `<win-rating-control>` |
| `segmented.js` | `<win-segmented>`, `<win-segmented-item>` |
| `selector-bar.js` | `<win-selector-bar>`, `<win-selector-bar-item>` |
| `settings-card.js` | `<win-settings-card>` |
| `settings-expander.js` | `<win-settings-expander>` |
| `slider.js` | `<win-slider>` |
| `split-button.js` | `<win-split-button>` |
| `tab-view.js` | `<win-tab-view>`, `<win-tab-view-item>` |
| `table-view.js` | `<win-table-view>`, `<win-table-view-column>` |
| `teaching-tip.js` | `<win-teaching-tip>` |
| `text-box.js` | `<win-text-box>` |
| `time-picker.js` | `<win-time-picker>` |
| `title-bar.js` | `<win-title-bar>` |
| `toggle-button.js` | `<win-toggle-button>` |
| `toggle-split-button.js` | `<win-toggle-split-button>` |
| `toggle-switch.js` | `<win-toggle-switch>` |
| `tooltip.js` | `<win-tooltip>` |
| `tree-view.js` | `<win-tree-view>`, `<win-tree-view-item>` |

## Angular

A component that uses the elements says so with `CUSTOM_ELEMENTS_SCHEMA`:

```ts
import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import '@winonweb/components/button.js';
import '@winonweb/components/checkbox.js';

@Component({
  selector: 'app-terms',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <win-checkbox #agree [checked]="agreed" (change)="agreed = agree.checked">I agree</win-checkbox>
    <win-button appearance="accent" [disabled]="!agreed" (click)="next()">Next</win-button>
  `,
})
export class Terms { /* ... */ }
```

`@import '@winonweb/tokens/index.css';` goes in `styles.css`. Pages can be rendered on a server.

Angular's forms know only HTML's own inputs. This directive connects them to the controls: write
`winControl` on the control, next to `formControlName`, `[formControl]` or `[(ngModel)]`.

```ts
import { Directive, ElementRef, forwardRef, inject } from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Directive({
  selector: '[winControl]',
  host: { '(input)': 'changed()', '(change)': 'changed()', '(focusout)': 'touched()' },
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => WinControl), multi: true }],
})
export class WinControl implements ControlValueAccessor {
  readonly #element = inject(ElementRef).nativeElement;
  readonly #property = 'checked' in this.#element ? 'checked' : 'value';
  #onChange = (_value: unknown) => {};
  touched = () => {};

  changed() { this.#onChange(this.#element[this.#property]); }
  writeValue(value: unknown) { this.#element[this.#property] = value ?? (this.#property === 'checked' ? false : ''); }
  registerOnChange(fn: (value: unknown) => void) { this.#onChange = fn; }
  registerOnTouched(fn: () => void) { this.touched = fn; }
  setDisabledState(disabled: boolean) { this.#element.disabled = disabled; }
}
```

## Pages from a server

A control gets its looks when its script has run. Until then its text shows without them, except for
what is closed at first, such as menus and tooltips: `@winonweb/tokens/index.css` hides that. To keep
the place of the controls empty instead:

```css
win-button:not(:defined), win-text-box:not(:defined) { visibility: hidden; }
```

## Icons

`icon="&#xE80F;"` takes a character of [Segoe Fluent Icons](https://learn.microsoft.com/windows/apps/design/style/segoe-fluent-icons-font), as in WinUI. Only Windows has
that font. On other systems `@winonweb/tokens` brings a small font of its own, with the icons inside the
controls and about 50 common ones: home, settings, search, save, share, mail and others
([the list](https://github.com/winuihub/winonweb/blob/main/packages/tokens/scripts/make-icon-font.py)). Windows does not load it.

Any other character is empty outside Windows. Use the `icon` slot for those, with an SVG:

```html
<win-navigation-view-item><svg slot="icon" viewBox="0 0 16 16">...</svg>Reports</win-navigation-view-item>
```

## With a coding agent

Coding agents guess at names that they have not learned yet. The package has guides for them, for exactly this version:
setup, the shell of an app, forms, lists, styling, testing, and each control. Put this in your `AGENTS.md` or `CLAUDE.md`:

```md
Before using WinOnWeb controls, read node_modules/@winonweb/components/guides/README.md.
```

Or install the [plugin `winonweb`](https://github.com/winuihub/winonweb#with-a-coding-agent), for Claude Code, Copilot and Codex.

## More

- [Changelog](https://github.com/winuihub/winonweb/blob/main/CHANGELOG.md) and
  [what comes next](https://github.com/winuihub/winonweb/blob/main/todo.md)
- [How close it is to WinUI](https://github.com/winuihub/winonweb/blob/main/docs/fidelity.md)

## License

MIT. Not affiliated with Microsoft. [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) has the licenses of WinUI, the Windows Community
Toolkit, Fluent UI System Icons and Lit.
