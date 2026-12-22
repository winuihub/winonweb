# Text

For WinOnWeb 0.1.0-beta.3. Written by a script: do not edit.

## AutoSuggestBox

Use an auto-suggest box to search, or to pick from more than a list can show. You decide what it suggests, so the suggestions can come from a server.

### `<win-auto-suggest-box>`

- `value`: The text. The `value` attribute sets it and is what a form reset returns to; typing changes the property only, as on `<input>`.
- `open`: Whether the suggestions are showing. They open by themselves as the user types, and never when there are none. Opening them moves focus to the box.
- `query-icon`: A glyph of the icon font for the search button, for example `\uE721`. Without an icon there is no button.
- property `itemsSource`: The suggestions: texts, or objects with a `textMemberPath`.
- `text-member-path`: The property of an object in `itemsSource` that has its text, for example `name` or `address.city`.
- property `updateTextOnSelect`: Whether a suggestion goes into the box when the arrow keys are on it or it is clicked.
- property `items`: The suggestions in the list, first to last.
- `placeholder`: Hint shown while empty.
- `header`: Text above the box; it labels the input.
- `description`: Text below the box; it describes the input.
- `readonly`: Not editable, still focusable and submitted.
- event `input`: The text changed, also when a suggestion was put in the box.
- event `textchanged`: 150 ms after the last change of the text; `detail` is `{ reason, text }`. Look up suggestions when `reason` is `user-input`. Not raised when a script sets `value`.
- event `querysubmitted`: The user pressed Enter, the search button or a suggestion; `detail` is `{ queryText, chosenSuggestion, item }`.
- event `suggestionchosen`: The arrow keys moved to a suggestion, or one was clicked; `detail` is `{ suggestion, item }`.
- event `open`: The suggestions opened.
- event `close`: The suggestions closed.
- event `change`: The text was committed: on submit, on blur after a change, or with the clear button.
- content: `win-auto-suggest-box-item` elements, instead of `itemsSource`.
- slot `query-icon`: A 12px icon for the search button, when a glyph from `query-icon` will not do.
- slot `header`: Rich header content; overrides the `header` attribute.

### `<win-auto-suggest-box-item>`

- property `selected`: Whether the arrow keys are on this suggestion. Set by the box.
- `value`: The text that goes into the box: the `value` attribute, else the item's own text.
- property `data`: What the box's events report as the suggestion: anything you set here, else `value`.
- content: The suggestion: text, or more than that with a `value`.

```html
<win-auto-suggest-box header="Cat breed" placeholder="Try &quot;short&quot; or &quot;blue&quot;" style="width: 300px"></win-auto-suggest-box>
```

```js
const cats = ['Abyssinian', 'American Shorthair', 'Bengal', 'British Shorthair', 'Burmese',
  'Exotic Shorthair', 'Maine Coon', 'Oriental Shorthair', 'Persian', 'Russian Blue', 'Siamese'];
const box = document.querySelector('win-auto-suggest-box');

box.addEventListener('textchanged', (e) => {
  // Not when the arrow keys put a suggestion in the box.
  if (e.detail.reason !== 'user-input') return;
  const text = e.detail.text.toLowerCase();
  box.itemsSource = text ? cats.filter((cat) => cat.toLowerCase().includes(text)) : [];
});
```

## NumberBox

Use a number box for an exact number. It rejects what is not one, and can step the value with buttons and the arrow keys.

### `<win-number-box>`

- `value`: The number; NaN when empty.
- `min`: WinUI Minimum.
- `max`: WinUI Maximum.
- `step`: WinUI SmallChange: a spin button, arrow key or wheel step. Default 1.
- `large-change`: WinUI LargeChange: a Page Up / Page Down step. Default 10.
- `spin-buttons`: WinUI SpinButtonPlacementMode. One of `hidden`, `inline`, `compact`. Default 'hidden'.
- `wrap`: WinUI IsWrapEnabled: stepping past one bound lands on the other.
- `accepts-expression`: WinUI AcceptsExpression: `+ - * / ^` and parentheses are evaluated on commit.
- `validation`: WinUI ValidationMode: `overwrite` reverts invalid text and clamps; `none` keeps it. Default 'overwrite'.
- property `formatter`: WinUI NumberFormatter. Defaults to the user's locale, no grouping, 10 significant digits.
- method `stepUp(n)`: Add `n` steps (SmallChange), as the up spin button does.
- method `stepDown(n)`: Subtract `n` steps (SmallChange), as the down spin button does.
- `placeholder`: Hint shown while empty.
- `header`: Text above the box; it labels the input.
- `description`: Text below the box; it describes the input.
- `readonly`: Not editable, still focusable and submitted.
- event `change`: `value` changed through the user (commit, step, spin button, wheel).
- event `input`: The text was edited (composed, from the inner input); `value` is not yet updated.
- slot `header`: Rich header content; overrides the `header` attribute.

```html
<win-number-box header="Quantity" value="10" min="0" spin-buttons="inline"></win-number-box>
```

## PasswordBox

Use a password box for anything that others should not read. A button shows the text while it is held down.

### `<win-password-box>`

- `value`: The password. The `value` attribute sets it and is what a form reset returns to; typing changes the property only.
- `reveal-mode`: WinUI PasswordRevealMode: `peek` (default) offers the reveal button, `hidden` never does, `visible` shows the password as plain text. Default 'peek'.
- property `passwordRevealed`: Whether the password is showing as plain text right now.
- `placeholder`: Hint shown while empty.
- `header`: Text above the box; it labels the input.
- `description`: Text below the box; it describes the input.
- `readonly`: Not editable, still focusable and submitted.
- event `input`: The password changed (composed, from the inner input).
- event `change`: The password was committed (blur after an edit).
- slot `header`: Rich header content; overrides the `header` attribute.

```html
<win-password-box header="Password" placeholder="Enter your password" style="width: 280px"></win-password-box>
```

## TextBox

Use a text box for short free text. Give it a header, so that people know what it is for once they have typed.

### `<win-text-box>`

- `value`: The text. The `value` attribute sets it and is what a form reset returns to; typing changes the property only, as on `<input>`.
- `type`: The native input type. `password` hides the clear button; prefer `<win-password-box>`. One of `text`, `search`, `email`, `url`, `tel`, `password`, `number`. Default 'text'.
- `placeholder`: Hint shown while empty.
- `header`: Text above the box; it labels the input.
- `description`: Text below the box; it describes the input.
- `readonly`: Not editable, still focusable and submitted.
- event `input`: The value changed by typing, pasting or the clear button (composed, from the inner input).
- event `change`: The value was committed (blur after an edit, or the clear button).
- slot `header`: Rich header content; overrides the `header` attribute.

```html
<win-text-box header="Name" placeholder="Enter your name" style="width: 280px"></win-text-box>
```
