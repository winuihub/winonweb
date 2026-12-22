# Status and info

For WinOnWeb 0.1.0-beta.3. Written by a script: do not edit.

## InfoBadge

Use an info badge on an icon, a button or a menu item, to point at something without stopping people.

### `<win-info-badge>`

- `value`: The number to show. Without one, or below 0 as in WinUI, there is none.
- `icon`: A glyph of the icon font, for example `\uE895`. For anything else use the `icon` slot.
- `severity`: `attention`, `informational`, `success`, `caution` or `critical`: the color. Without one it is the accent color.
- `severity-icon`: Show the icon that WinUI has for the severity (its AttentionIconInfoBadgeStyle and so on).
- slot `icon`: An icon of your own, 8 by 8, such as an SVG.

```html
<win-info-badge severity="attention" value="5"></win-info-badge>
```

## InfoBar

Use an info bar for a message that matters now but does not stop people, such as a lost connection. It stays until it is closed or no longer true.

### `<win-info-bar>`

- `open`: Whether the bar is shown.
- `severity`: `informational` (default), `success`, `warning` or `error`: the background and icon. Default 'informational'.
- `heading`: The bold title. Named `heading` so it does not become a native tooltip.
- `message`: The message text.
- `no-close`: Whether the close button shows. Reflects as the inverted `no-close` attribute.
- `no-icon`: Whether the severity icon shows. Reflects as the inverted `no-icon` attribute.
- event `closed`: The bar closed; `detail.reason` as for `closing`.
- event `closebuttonclick`: The close button was pressed (before `closing`).
- event `closing`: The bar is about to close; `detail.reason` is `close-button` or `programmatic`. Cancelable: `preventDefault()` keeps it open.
- content: Extra content under the text.
- slot `action`: An action, usually a `win-button` or `win-hyperlink-button`.
- slot `icon`: A custom 16px icon in place of the severity icon.

```html
<win-info-bar open heading="Title" message="Something that people should know, or act on."></win-info-bar>
```

## ProgressBar

Use a progress bar for work that takes more than a moment. Without a value it only shows that something is going on.

### `<win-progress-bar>`

- `value`: Progress between `min` and `max`. Default 0.
- `min`: WinUI Minimum, default 0. Default 0.
- `max`: WinUI Maximum, default 100. Default 100.
- `indeterminate`: Running with no known progress.
- `paused`: Paused: caution color.
- `error`: Failed: critical color, takes precedence over paused.

```html
<win-progress-bar label="Upload" value="60" style="width: 240px"></win-progress-bar>
```

## ProgressRing

Use a progress ring while a part of the page waits for its content. With a value it fills instead of spinning.

### `<win-progress-ring>`

- `value`: Progress between `min` and `max`; NaN (no value) spins.
- `min`: WinUI Minimum, default 0. Default 0.
- `max`: WinUI Maximum, default 100. Default 100.
- `indeterminate`: Spin even when a value is set.
- `inactive`: WinUI IsActive: false hides the ring (keeping its size) and stops it. Attribute: `inactive`.
- property `isIndeterminate`: Whether the ring spins: `indeterminate`, or no value.

```html
<win-progress-ring label="Loading" style="width: 16px; height: 16px"></win-progress-ring>
<win-progress-ring label="Loading"></win-progress-ring>
<win-progress-ring label="Loading" value="60" style="width: 60px; height: 60px"></win-progress-ring>
```

## ToolTip

Use a tooltip to name a button that has only an icon, or to give its shortcut. Touch does not show it, so nothing essential goes there.

### `<win-tooltip>`

- `for`: Id of the owner element, in the same document or shadow root. Without it the owner is the parent element.
- `open`: Whether the tooltip is showing. Setting it shows the tooltip against the owner, as a keyboard tooltip.
- `placement`: Preferred side: `top`, `bottom`, `left` or `right`. It flips when that side has no room. Default 'top'.
- property `owner`: The element the tooltip describes.
- method `show()`: Show the tooltip now, against the owner.
- method `hide()`: Hide the tooltip now.
- event `open`: The tooltip opened.
- event `close`: The tooltip closed.
- content: The tooltip text, or any inline content.

```html
<win-button appearance="subtle" aria-label="Save">
  <span slot="icon" class="icon">&#xE74E;</span>
  <win-tooltip>Save (Ctrl+S)</win-tooltip>
</win-button>
```
