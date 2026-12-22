# Tokens

For WinOnWeb 0.1.0-beta.3. Written by a script: do not edit.

Write `--win-` before each name: `var(--win-text-fill-color-primary)`. The colors follow light, dark and high contrast.

## Text and icons

`accent-text-fill-color-disabled`, `accent-text-fill-color-primary`, `accent-text-fill-color-secondary`, `accent-text-fill-color-tertiary`, `text-fill-color-disabled`, `text-fill-color-inverse`, `text-fill-color-primary`, `text-fill-color-secondary`, `text-fill-color-tertiary`, `text-on-accent-aa-fill-color-disabled`, `text-on-accent-aa-fill-color-primary`, `text-on-accent-aa-fill-color-secondary`, `text-on-accent-fill-color-default`, `text-on-accent-fill-color-disabled`, `text-on-accent-fill-color-primary`, `text-on-accent-fill-color-secondary`, `text-on-accent-fill-color-selected-text`

## Backgrounds

`accent-fill-color-default`, `accent-fill-color-disabled`, `accent-fill-color-secondary`, `accent-fill-color-selected-text-background`, `accent-fill-color-tertiary`, `card-background-fill-color-default`, `card-background-fill-color-secondary`, `card-background-fill-color-tertiary`, `control-fill-color-default`, `control-fill-color-disabled`, `control-fill-color-input-active`, `control-fill-color-quarternary`, `control-fill-color-secondary`, `control-fill-color-tertiary`, `control-fill-color-transparent`, `layer-fill-color-alt`, `layer-fill-color-default`, `smoke-fill-color-default`, `solid-background-fill-color-base`, `solid-background-fill-color-base-alt`, `solid-background-fill-color-quarternary`, `solid-background-fill-color-quinary`, `solid-background-fill-color-secondary`, `solid-background-fill-color-senary`, `solid-background-fill-color-tertiary`, `solid-background-fill-color-transparent`, `subtle-fill-color-disabled`, `subtle-fill-color-secondary`, `subtle-fill-color-tertiary`, `subtle-fill-color-transparent`

## Status

`system-fill-color-attention`, `system-fill-color-attention-background`, `system-fill-color-caution`, `system-fill-color-caution-background`, `system-fill-color-critical`, `system-fill-color-critical-background`, `system-fill-color-neutral`, `system-fill-color-neutral-background`, `system-fill-color-solid-attention-background`, `system-fill-color-solid-neutral`, `system-fill-color-solid-neutral-background`, `system-fill-color-success`, `system-fill-color-success-background`

## Borders and lines

`card-stroke-color-default`, `card-stroke-color-default-solid`, `control-stroke-color-default`, `control-stroke-color-for-aa-fill-on-image`, `control-stroke-color-for-strong-fill-when-on-image`, `control-stroke-color-on-accent-default`, `control-stroke-color-on-accent-disabled`, `control-stroke-color-on-accent-secondary`, `control-stroke-color-on-accent-tertiary`, `control-stroke-color-secondary`, `divider-stroke-color-default`, `surface-stroke-color-default`, `surface-stroke-color-flyout`, `surface-stroke-color-inverse`

## Type, for `font`

`type-body`, `type-body-large`, `type-body-large-strong`, `type-body-strong`, `type-caption`, `type-display`, `type-subtitle`, `type-title`, `type-title-large`

## Space

`space-0`, `space-12`, `space-16`, `space-2`, `space-20`, `space-24`, `space-32`, `space-36`, `space-4`, `space-40`, `space-48`, `space-56`, `space-8`

## Corners and shadows

`corner-radius-circle`, `corner-radius-control`, `corner-radius-none`, `corner-radius-overlay`, `elevation-card`, `elevation-dialog`, `elevation-flyout`, `elevation-tooltip`

## Fonts

`font-family-caption`, `font-family-display`, `font-family-icons`, `font-family-mono`, `font-family-small`, `font-family-text`

## Classes

- Borders with WinUI's raised edge, for something of your own: `win-control-elevation-border`, on an accent fill
  `win-accent-control-elevation-border`, on a text field `win-text-control-elevation-border`, on a circle
  `win-circle-elevation-border`. Give the fill as `background-color`, and the corners.
- Surfaces: `win-mica`, `win-layer`, `win-card`, `win-acrylic`. A line: `<hr class="win-divider">`.

## Other colors for a control

Seldom right: people expect Windows' own. Where it is, as for a button that deletes, use the name of WinUI's brush, on the
control or around it: ButtonForegroundPointerOver is `--win-button-foreground-pointer-over`. Each state has its own, so set
those for `-pointer-over` and `-pressed` too. The buttons (`button`, `accent-button`, `subtle-button`,
`toggle-button`, `hyperlink-button`, `split-button`), the text boxes (`text-control`) and `navigation-view-item` have
`-background`, `-foreground` and `-border-brush`. In XAML the same names go in the control's `Resources`.
