# Basic input

For WinOnWeb 0.1.0-beta.5. Written by a script: do not edit.

## Button

Use a button to start an action at once, such as saving a file or sending a form. For going to another page, use a HyperlinkButton.

### `<win-button>`

- `appearance`: Visual style: `standard` (DefaultButtonStyle), `accent` (AccentButtonStyle) or `subtle` (SubtleButtonStyle). Default 'standard'.
- `type`: Form behavior, as on `<button>`: `submit` submits the owning form, `reset` resets it. One of `button`, `submit`, `reset`. Default 'button'.
- `value`: Submitted as `name=value` when this button submits its form.
- event `click`: Native click, also fired on keyboard activation. Not fired while disabled. `preventDefault()` cancels the submit or reset, as on `<button>`.
- content: The button's label.
- slot `icon`: An optional 16px icon shown before the label.

```html
<win-button>Save changes</win-button>
<output></output>
```

```js
let count = 0;
document.querySelector('win-button').addEventListener('click', () => {
  count++;
  document.querySelector('output').textContent = `Pressed ${count} ${count === 1 ? 'time' : 'times'}`;
});
```

## CheckBox

Use check boxes for choices that do not exclude each other, and for a choice that counts only once a form is sent. For a setting that takes effect at once, use a ToggleSwitch.

### `<win-checkbox>`

- `checked`: Checked.
- `indeterminate`: Mixed state. Takes visual precedence over `checked`.
- `three-state`: Clicking cycles checked -> indeterminate -> unchecked.
- `value`: Submitted as `name=value` while checked. Defaults to `on`, as for `<input type=checkbox>`. Default 'on'.
- method `toggle()`: Toggle as a click would and fire input/change.
- event `input`: The user changed the state.
- event `change`: The user changed the state.
- content: The label. Wraps; clicking it toggles the box.

```html
<win-checkbox checked>Send me updates</win-checkbox>
```

## ComboBox

Use a combo box when there are more than a few choices, or when space is short. With only a few choices, RadioButtons let people see them all. An editable combo box also takes a value that is not in the list: typing completes it from the items, and the textsubmitted event can check what matches none.

### `<win-combo-box>`

- `open`: Whether the drop-down is showing.
- `placeholder`: Shown while nothing is selected.
- `header`: Text above the box; it labels the combo box.
- `description`: Text below the box.
- `editable`: The box is a text box: typing completes the text from the items, and text that matches none is the value. The list then opens below the box.
- property `items`: The `win-combo-box-item` children, in order.
- property `selectedItem`: The selected item, or null.
- property `text`: The text the box shows: the selected item's, or with `editable` the value typed by the user. Setting it selects the item with that text; with `editable`, other text becomes the value.
- `selected-index`: Index of the selected item, -1 for none. The attribute is the one to start with.
- `value`: The selected item's value, '' for none. Setting it selects the item with that value. The attribute is the one to start with, and an item with `selected` counts for more.
- event `input`: The user chose a different item. With `editable`, also while typing, as the text matches another item.
- event `change`: The user chose a different item. With `editable`, when the choice is committed: Enter, leaving the box, or closing the list.
- event `open`: The drop-down opened.
- event `close`: The drop-down closed.
- event `textsubmitted`: With `editable`: the user committed text that matches no item. `detail`: `{ text }`. Cancelable: `preventDefault()` says that you handled it, by adding an item and selecting it, for example; otherwise the text becomes the value.
- content: `win-combo-box-item` elements.
- slot `header`: Rich header content; overrides the `header` attribute.

### `<win-combo-box-item>`

- `selected`: Selected when the page loads and after a form reset: the `selected` attribute, as on `<option>`. The combo box's current choice is `selected`.
- property `selected`: Whether this is the combo box's current selection. Set by the combo box.
- `value`: The submitted value: the `value` attribute, else the text.
- content: The item's text.

```html
<win-combo-box header="Color" placeholder="Pick a color" style="width: 200px">
  <win-combo-box-item value="blue">Blue</win-combo-box-item>
  <win-combo-box-item value="green">Green</win-combo-box-item>
  <win-combo-box-item value="red">Red</win-combo-box-item>
  <win-combo-box-item value="yellow" disabled>Yellow</win-combo-box-item>
</win-combo-box>
<output></output>
```

```js
const box = document.querySelector('win-combo-box');
box.addEventListener('change', () => {
  document.querySelector('output').textContent = `Value: ${box.value}`;
});
```

## DropDownButton

Use a drop-down button for a group of related commands. When one of them is the usual choice, use a SplitButton.

### `<win-drop-down-button>`

- property `flyout`: The menu or flyout in the `flyout` slot.
- event `click`: Native click, also fired on keyboard activation. Not fired while disabled.
- content: The button's content: text, or an icon such as a 20px glyph.
- slot `flyout`: The `win-menu-flyout` or `win-flyout` the button opens.

```html
<win-drop-down-button>
  Email
  <win-menu-flyout slot="flyout" label="Email">
    <win-menu-flyout-item>Send</win-menu-flyout-item>
    <win-menu-flyout-item>Reply</win-menu-flyout-item>
    <win-menu-flyout-item>Reply All</win-menu-flyout-item>
  </win-menu-flyout>
</win-drop-down-button>
```

## HyperlinkButton

Use a hyperlink button to go somewhere. With `href` it is a real link, so it can open in a new tab.

### `<win-hyperlink-button>`

- `href`: The URL to navigate to. Without it the control is a plain button.
- `target`: Where to open `href`, as on `<a>`: `_self` (default), `_blank`, a frame name.
- `rel`: Link relationship, as on `<a>` (e.g. `noopener noreferrer`).
- `download`: Download `href` instead of navigating, as on `<a download>`.
- event `click`: On every activation, before navigation. Call `preventDefault()` to stop the navigation.
- content: The label.
- slot `icon`: An optional 16px icon before the label.

```html
<win-hyperlink-button href="#/button">Go to Button</win-hyperlink-button>
```

## RadioButton

Use radio buttons for two to seven choices that exclude each other. For more, use a ComboBox.

### `<win-radio-group>`

- `header`: Header text above the options; also the group's accessible name.
- `max-columns`: Options fill columns top to bottom, at most this many columns. Default 1.
- property `options`: The options, in document order.
- `value`: The checked option's `value`, or `null`. Setting it checks the first option with that value. The attribute is the one to start with, and an option with `checked` counts for more.
- `selected-index`: Index of the checked option, or -1. The attribute is the one to start with.
- event `change`: Bubbles from the option the user selected.
- content: The `<win-radio-button>` options.
- slot `header`: Rich header content; overrides the `header` attribute.

### `<win-radio-button>`

- `checked`: Selected. Checking one option clears the others in its group.
- `value`: Submitted as `name=value` while checked. Defaults to `on`, as for `<input type=radio>`. Default 'on'.
- property `group`: The radios this one is exclusive with, itself included, in document order. Elements not upgraded yet are left out; they sync the group when they upgrade.
- event `input`: The user selected this option.
- event `change`: The user selected this option.
- content: The label. Wraps; clicking it selects the option.

```html
<win-radio-group header="Size">
  <win-radio-button name="size" value="small">Small</win-radio-button>
  <win-radio-button name="size" value="medium" checked>Medium</win-radio-button>
  <win-radio-button name="size" value="large">Large</win-radio-button>
</win-radio-group>
```

## RatingControl

Use a rating control to let people rate something, or to show how others rated it with a placeholder until they rate it themselves. Choosing the current rating again clears it.

### `<win-rating-control>`

- `max-rating`: The number of stars, at least 1. Default 5.
- `placeholder-value`: A rating to show while there is none, such as an average. -1 for none. Default -1.
- `initial-set-value`: The rating the first arrow key gives when there is none. Default 1.
- `no-clear`: Whether choosing the current rating again clears it. The attribute `no-clear` turns it off.
- `readonly`: Shows the rating without letting it change.
- `caption`: Text after the stars, such as the number of ratings.
- `value`: The rating, from 1 to `max-rating`, or -1 for none. Fractions show as part of a star. The attribute is the one to start with.
- event `input`: The user changed the rating.
- event `change`: The user changed the rating.

```html
<win-rating-control label="Rating" value="3"></win-rating-control>
<output>Value: 3</output>
```

```js
const rating = document.querySelector('win-rating-control');
rating.addEventListener('change', () => {
  document.querySelector('output').textContent = `Value: ${rating.value}`;
});
```

## Slider

Use a slider for a value that people judge by its effect, such as volume or brightness. When the exact number matters, use a NumberBox.

### `<win-slider>`

- `value`: The current value. The `value` attribute is also the form reset value. Default 0.
- `min`: Lowest value. Default 0.
- `max`: Highest value. Default 100.
- `step`: Values snap to min + n * step; arrow keys move by one step. Default 1.
- `large-change`: Page Up / Page Down move by this much. Default 10.
- `header`: Text above the slider; also its accessible name.
- `tick-frequency`: Distance between ticks; 0 shows none. Default 0.
- `tick-placement`: Where ticks are drawn when `tick-frequency` is set. Default `inline`. One of `none`, `inline`, `outside`, `top-left`, `bottom-right`. Default 'inline'.
- `value-text`: Announced instead of the number (aria-valuetext), e.g. "40%".
- method `stepUp(n)`: Increase by `n` steps (1 by default), as the Up or Right arrow does.
- method `stepDown(n)`: Decrease by `n` steps (1 by default), as the Down or Left arrow does.
- event `input`: The value changed while dragging or by a key.
- event `change`: The value was committed: on release after a drag, or per key press.
- slot `header`: Rich header content; overrides the `header` attribute.

```html
<win-slider header="Volume" value="40" style="width: 240px"></win-slider>
<output>40</output>
```

```js
const slider = document.querySelector('win-slider');
slider.addEventListener('input', () => {
  document.querySelector('output').textContent = slider.value;
});
```

## SplitButton

Use a split button when one command of a group is the usual choice: pressing the button runs it, and the arrow shows the rest.

### `<win-split-button>`

- property `flyout`: The menu or flyout in the `flyout` slot.
- method `openFlyout()`: Open the menu.
- method `closeFlyout()`: Close the menu.
- event `click`: The primary action: native click, also fired by Space and Enter. Not fired while disabled.
- content: The primary half's content: text, or an element such as a colour swatch.
- slot `flyout`: The `win-menu-flyout` (or `win-flyout`) the chevron half opens.

```html
<win-split-button>
  Save
  <win-menu-flyout slot="flyout" label="Save">
    <win-menu-flyout-item>Save as</win-menu-flyout-item>
    <win-menu-flyout-item>Save a copy</win-menu-flyout-item>
  </win-menu-flyout>
</win-split-button>
```

## ToggleButton

Use a toggle button for a mode that is on or off, such as bold text. For a setting, use a ToggleSwitch.

### `<win-toggle-button>`

- `checked`: Pressed in.
- `indeterminate`: Mixed state; looks unchecked.
- `three-state`: Clicking cycles checked -> indeterminate -> unchecked.
- `value`: Submitted as `name=value` while checked. Defaults to `on`. Default 'on'.
- method `toggle()`: Toggle as a click would and fire input/change.
- event `input`: The user toggled the button.
- event `change`: The user toggled the button.
- content: The label.
- slot `icon`: An optional 16px icon before the label.

```html
<win-toggle-button checked>Bold</win-toggle-button>
```

## ToggleSplitButton

Use a toggle split button for a feature that is on or off and comes in a few kinds, such as bullets in a list. Pressing the button switches it, and the arrow shows the kinds.

### `<win-toggle-split-button>`

- `checked`: Turned on.
- `value`: Submitted as `name=value` while checked. Defaults to `on`. Default 'on'.
- method `toggle()`: Toggle as a click on the primary half would, and fire `input` and `change`.
- property `flyout`: The menu or flyout in the `flyout` slot.
- method `openFlyout()`: Open the menu.
- method `closeFlyout()`: Close the menu.
- event `input`: The user toggled the button.
- event `change`: The user toggled the button.
- event `click`: The primary half was clicked, after it toggled. Not fired while disabled.
- content: The primary half's content: text, or an element such as an icon of 20.
- slot `flyout`: The `win-menu-flyout` (or `win-flyout`) the chevron half opens.

```html
<win-toggle-split-button aria-label="Bullets">
  <span class="icon">&#xE8FD;</span>
  <win-menu-flyout slot="flyout" label="Bullet style">
    <win-menu-flyout-item type="radio" value="disc" checked>Dots</win-menu-flyout-item>
    <win-menu-flyout-item type="radio" value="square">Squares</win-menu-flyout-item>
    <win-menu-flyout-item type="radio" value="decimal">Numbers</win-menu-flyout-item>
  </win-menu-flyout>
</win-toggle-split-button>
<ul>
  <li>Milk</li>
  <li>Bread</li>
  <li>Apples</li>
</ul>
```

```js
const button = document.querySelector('win-toggle-split-button');
const list = document.querySelector('ul');
let style = 'disc';
const show = () => (list.style.listStyle = button.checked ? style : 'none');

button.addEventListener('click', (e) => {
  // Choosing a style also turns the bullets on.
  if (e.target !== button && e.target.value) {
    style = e.target.value;
    button.checked = true;
  }
  show();
});
```

## ToggleSwitch

Use a toggle switch for a setting that takes effect at once. In a form that has to be sent, use a CheckBox.

### `<win-toggle-switch>`

- `checked`: On.
- `header`: Header text. Also the accessible name unless the host has its own `aria-label`.
- `on-content`: Text shown while on. WinUI's default OnContent is "On". Default 'On'.
- `off-content`: Text shown while off. WinUI's default OffContent is "Off". Default 'Off'.
- `value`: Submitted as `name=value` while on. Defaults to `on`. Default 'on'.
- method `toggle()`: Flip the switch as a user would, firing input/change.
- event `input`: The user changed the state.
- event `change`: The user changed the state.
- slot `header`: Header above the switch. Overrides the `header` attribute.
- slot `on`: Content shown to the right of the switch while on. Overrides `on-content`.
- slot `off`: Content shown to the right of the switch while off. Overrides `off-content`.

```html
<win-toggle-switch header="Focus" on-content="Notifications are paused" off-content="Notifications come in"></win-toggle-switch>
```
