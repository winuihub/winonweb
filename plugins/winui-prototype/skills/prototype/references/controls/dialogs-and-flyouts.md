# Dialogs and flyouts

For WinOnWeb 0.1.0-beta.4. Written by a script: do not edit.

## ContentDialog

Use a dialog when people have to answer before they go on. It holds focus until it closes. For anything less urgent, use a Flyout or an InfoBar.

### `<win-content-dialog>`

- `open`: Whether the dialog is showing. Setting it is `show()` / `hide()` without the promise.
- `heading`: The title. Named `heading` so it does not become a native tooltip.
- `primary-button-text`: Text of the primary button; empty hides it.
- `secondary-button-text`: Text of the secondary button; empty hides it.
- `close-button-text`: Text of the close button; empty hides it.
- `default-button`: The button Enter invokes, drawn with the accent style: `none` (default), `primary`, `secondary` or `close`. Default 'none'.
- `primary-button-disabled`: Disables the primary button.
- `secondary-button-disabled`: Disables the secondary button.
- `full-size`: Stretch to the maximum height.
- method `show()`: Show the dialog. Resolves with `primary` or `secondary` for those buttons and `none` for the close button, Escape or `hide()`. Rejects when another dialog is open.
- method `hide()`: Close the dialog with result `none`. Raises `closing`, which can cancel it.
- property `result`: The result the dialog last closed with, or is closing with. One of `primary`, `secondary`, `none`.
- event `opened`: The dialog finished opening.
- event `closed`: The dialog closed; `detail.result` as for `closing`.
- event `primarybuttonclick`: The primary button was invoked. Cancelable: `preventDefault()` keeps the dialog open.
- event `secondarybuttonclick`: The secondary button was invoked. Cancelable.
- event `closebuttonclick`: The close button was invoked, or Escape pressed. Cancelable.
- event `closing`: The dialog is about to close; `detail.result` says why. Cancelable.
- content: The dialog content.
- slot `heading`: Rich title content, in place of the `heading` attribute.

```html
<win-button>Show dialog</win-button>
<output></output>
<win-content-dialog heading="Save your work?" primary-button-text="Save" secondary-button-text="Don't save" close-button-text="Cancel" default-button="primary">
  <p>Your changes are lost if you do not save them.</p>
  <win-checkbox>Save a copy in the cloud</win-checkbox>
</win-content-dialog>
```

```js
const dialog = document.querySelector('win-content-dialog');
document.querySelector('win-button').addEventListener('click', async () => {
  const result = await dialog.show();
  document.querySelector('output').textContent = `Result: ${result}`;
});
```

## Flyout

Use a flyout for a quick confirmation or a few fields. A press anywhere else closes it.

### `<win-flyout>`

- `open`: Whether the flyout is showing. Setting it opens beside the `anchor` element.
- `anchor`: The id of the element that opens the flyout and that it is placed against.
- `placement`: Where it opens beside its anchor. Unset means `top`, WinUI's default; a drop-down button opens it `bottom-start`. One of `top`, `bottom`, `left`, `right`, `top-start`, `top-end`, `bottom-start`, `bottom-end`, `left-start`, `left-end`, `right-start`, `right-end`.
- `trigger`: What opens it from the anchor: `click` (a button's Flyout) or `contextmenu` (ContextFlyout). Default 'click'.
- method `showAt(anchor, options)`: Open beside `anchor` (default: the `anchor` attribute's element), or at a point with `{ x, y }`.
- method `show()`: Open beside the `anchor` element.
- method `hide()`: Close it.
- event `open`: The flyout opened.
- event `close`: The flyout closed.
- content: The content.

```html
<win-button id="empty-cart">Empty cart</win-button>
<win-flyout anchor="empty-cart">
  <p>All items will be removed. Do you want to continue?</p>
  <win-button class="confirm">Yes, empty my cart</win-button>
</win-flyout>
```

```js
const flyout = document.querySelector('win-flyout');
document.querySelector('.confirm').addEventListener('click', () => flyout.hide());
```

## TeachingTip

Use a teaching tip to show something new at the moment it helps. Do not use it for errors or for what people must know.

### `<win-teaching-tip>`

- `open`: Whether the tip is showing.
- `anchor`: The id of the element the tip points at. Without one, or a `target`, the tip is untargeted.
- property `target`: The element the tip points at, instead of `anchor`.
- `heading`: The bold title. Named `heading` so it does not become a native tooltip.
- `subtitle`: The text under the title.
- `placement`: Where to open, if it fits there. `top-right` is above the target, extending to its right; without a target these are the window's edges and corners. One of `auto`, `top`, `bottom`, `left`, `right`, `top-left`, `top-right`, `bottom-left`, `bottom-right`, `left-top`, `left-bottom`, `right-top`, `right-bottom`, `center`. Default 'auto'.
- `placement-margin`: Space between the tip and its target, or added to the space at the window's edge. Default 0.
- `tail`: When the tail shows: `auto` (with a target), `visible` or `collapsed`. Default 'auto'.
- `light-dismiss`: Close on a press outside, Escape or the window losing focus, and take focus on opening.
- `action-button-text`: Text of the action button; empty hides it.
- `action-button-appearance`: The action button's look: `standard`, `accent` or `subtle`. Default 'standard'.
- `close-button-text`: Text of a close button in the footer; empty shows an X in the corner, unless the tip is light-dismiss.
- `hero-placement`: Which end the hero content is at: `auto` (away from the tail), `top` or `bottom`. Default 'auto'.
- event `closing`: The tip is about to close; `detail.reason` is `close-button`, `light-dismiss` or `programmatic`. Cancelable: `preventDefault()` keeps it open.
- event `closed`: The tip closed; `detail.reason` as for `closing`.
- event `actionbuttonclick`: The action button was clicked. The tip stays open.
- event `closebuttonclick`: The close button was clicked; `closing` follows.
- content: The content, between the subtitle and the buttons. It has no margin of its own, as in WinUI.
- slot `icon`: A 20px icon before the title.
- slot `hero`: An image or illustration that spans the tip.

```html
<win-button id="save-tip">Show tip</win-button>
<win-teaching-tip anchor="save-tip" heading="Saving is automatic" subtitle="Your changes are kept as you make them.">
</win-teaching-tip>
```

```js
document.querySelector('win-button').addEventListener('click', () => {
  document.querySelector('win-teaching-tip').open = true;
});
```
