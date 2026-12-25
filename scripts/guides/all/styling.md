# Styling

For WinOnWeb {{version}}.

- **Colors only from tokens.** They follow light, dark and high contrast. A literal color is right in one of the three.
- **Do not style a control from outside** beyond its size and place: no CSS reaches into it, and people know how Windows'
  controls look. For another color there are [names for each part](#other-colors-for-a-control), and `::part()` for the rest.
- **Lay out with flex and grid**, in steps of 4: 4 between setting cards, 8 between buttons, 16 between fields, 24 between
  sections, 56 at the sides of a page (16 in a narrow window).
- **One accent button in a view.** The others are standard.
- Write `margin-inline-start`, not `margin-left`, if the app has languages that are written from right to left. The controls
  follow `dir="rtl"`.

```css
.panel {
  padding: 16px;
  color: var(--win-text-fill-color-primary);
  background: var(--win-card-background-fill-color-default);
  border: 1px solid var(--win-card-stroke-color-default);
  border-radius: var(--win-corner-radius-overlay);
}
.panel h2 { font: var(--win-type-subtitle); margin: 0 0 12px; }
.panel .hint { font: var(--win-type-caption); color: var(--win-text-fill-color-secondary); }
```

Ready classes: `win-card`, `win-title`, `win-subtitle`, `win-body`, `win-body-strong`, `win-caption`, `win-text-secondary`.

## An accent color of your own

People choose theirs in Windows, and the default is Windows' blue. For a brand's, once at the start:

```js
import { applyAccent } from '@winonweb/tokens/accent';
applyAccent('#107c10');
```

Every control and the accent tokens follow, with lighter and darker steps for the two themes.

## Icons

`icon` takes a character of Windows' icon font, Segoe Fluent Icons. For one in your own markup:
`font-family: var(--win-font-family-icons)`, with `aria-hidden="true"`.

**Only Windows has that font.** These also show on a Mac, on Linux and on phones, from a small font that comes with the tokens:

{{icons}}.

For any other icon use an SVG in the control's `icon` slot, unless the app runs only on Windows. Then the
[whole font](https://learn.microsoft.com/windows/apps/design/iconography/segoe-fluent-icons-font) is there. Never write a code
from memory: a wrong one shows another icon, or an empty box.

# The tokens

{{tokens}}
