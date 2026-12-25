# Layout

For WinOnWeb 0.1.0-beta.5. Written by a script: do not edit.

## Expander

Use an expander for details that most people do not need.

### `<win-expander>`

- `expand-direction`: Where the content goes: `down`, below the header (default), or `up`, above it. Default 'down'.
- `horizontal-content-alignment`: `center` (default), `left`, `right` or `stretch`. Default 'center'.
- `header`: The header text. For anything richer use the `header` slot.
- `expanded`: Whether the content shows.
- method `focus(options)`: Focus the header, the expander's one tab stop of its own.
- event `expanding`: The content is about to show. Not cancelable, as in WinUI; fill lazy content here.
- event `collapsed`: The expander was closed; the content is sliding out.
- content: The content.
- slot `header`: Rich header content; overrides the `header` attribute.

```html
<win-expander header="Delivery" style="width: 320px">
  Orders leave our warehouse within two days.
</win-expander>
```

## TitleBar

Use a title bar at the top of a page that is an app. In an installed web app it can be the real title bar of the window: with "window-controls-overlay" in the "display_override" of its manifest, it keeps clear of the window’s buttons and drags the window.

### `<win-title-bar>`

- `heading`: The name of the app or window.
- `subtitle`: What comes after the title, such as "Preview".
- `back-button-visible`: Whether the back button shows.
- `back-button-disabled`: Grays out the back button, for when there is no page to go back to.
- `pane-toggle-button-visible`: Whether the button for a navigation pane shows.
- event `backrequested`: The back button was pressed.
- event `panetogglerequested`: The pane button was pressed.
- content: What is in the middle, such as a search box or tabs. Give it a width.
- slot `left-header`: What comes before the icon and the title.
- slot `icon`: The app's icon, 16 wide and high: an image, an SVG or a glyph of the icon font.
- slot `right-header`: What is at the end, such as the person's picture.

```html
<win-title-bar heading="Notes" subtitle="Preview" back-button-visible pane-toggle-button-visible>
  <span slot="icon">&#xE8A5;</span>
</win-title-bar>
<output>Press a button.</output>
```

```js
const bar = document.querySelector('win-title-bar');
const output = document.querySelector('output');
bar.addEventListener('backrequested', () => (output.textContent = 'Back'));
bar.addEventListener('panetogglerequested', () => (output.textContent = 'Open or close the pane'));
```
