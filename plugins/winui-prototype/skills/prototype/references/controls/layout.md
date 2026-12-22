# Layout

For WinOnWeb 0.1.0-beta.2. Written by a script: do not edit.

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
