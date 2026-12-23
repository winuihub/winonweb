import { css, type CSSResult } from 'lit';
import { ACCENT_CONTROL_ELEVATION, hostStates, states } from '../base/brushes.js';
import { transition } from '../base/styles.js';

/**
 * WinUI DefaultAppBarButtonStyle and AppBarButtonOverflowStyle, DefaultAppBarToggleButtonStyle
 * and AppBarToggleButtonOverflowStyle (generic.xaml, WinAppSDK WinUI 2.3.9). Measured against
 * WinUI 3 at 200% (reference store, controls/CommandBar).
 *
 * One shadow tree serves every place a command can be; the command bar says which with custom
 * states (`place()`):
 *
 *   bottom (FullSize)  68 wide, 64 tall: a 16px icon 16 from the top, the label (12px, centred,
 *                      wrapping) 2 under it, 8 from the bottom. InnerBorder margin 2,6,2,6.
 *   compact            the same in a closed bar: no label, InnerBorder margin 2,6,2,22.
 *   label-right        48 tall, as wide as its content: icon margin 12,16,0,10, label margin
 *                      8,16,12,10, InnerBorder margin 2,6,2,6.
 *   label-collapsed    68 wide, 48 tall, the icon alone.
 *   overflow           a 32px row in the "..." menu: InnerBorder margin 4,0,4,0, label 14px
 *                      (padding 0,5,0,8) 12 from the start, 38 with a check or an icon column,
 *                      76 with both; icon 16px at 12 (38 with a check column); check glyph at
 *                      12; accelerator (Caption) at the end, margin 24,0,12,0, as wide as the
 *                      widest in the menu, its text at the start of that column.
 *
 * InnerBorder (`.base`): CornerRadius 4, a background transition of 83ms. It is the focus
 * target: the ring lies 3px outside it (FocusVisualMargin -3), in the bar and in the menu.
 *
 *   rest      SubtleFillColorTransparent   TextFillColorPrimary
 *   hover     SubtleFillColorSecondary     TextFillColorPrimary
 *   pressed   SubtleFillColorTertiary      TextFillColorSecondary
 *   disabled  SubtleFillColorDisabled      TextFillColorDisabled
 *
 * The accelerator is TextFillColorSecondary (Tertiary pressed, Disabled disabled).
 */
const NO_BORDER = 'control-fill-color-transparent';
const TEXT = ['text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-secondary', 'text-fill-color-disabled'] as const;
const OVERFLOW_TEXT = ['', 'text-fill-color-primary', 'text-fill-color-secondary', 'text-fill-color-disabled'] as const;
const buttonStates = (button: 'app-bar-button' | 'app-bar-toggle-button'): CSSResult =>
  states(hostStates(), {
    '--_bg': [
      `${button}-background`,
      'subtle-fill-color-transparent',
      'subtle-fill-color-secondary',
      'subtle-fill-color-tertiary',
      'subtle-fill-color-disabled',
    ],
    '--_fg': [`${button}-foreground`, ...TEXT],
    '--_accel-fg': [
      `${button}-keyboard-accelerator-text-foreground`,
      'text-fill-color-secondary',
      'text-fill-color-secondary',
      'text-fill-color-tertiary',
      'text-fill-color-disabled',
    ],
    /* The button's own has a name too, and no thickness to show it with. */
    ...(button === 'app-bar-toggle-button' && { '--_border': [`${button}-border-brush`, NO_BORDER] }),
  });

const appBarButtonBox = css`
  :host {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    flex: none;
    position: relative;
    vertical-align: top;
    width: 68px;
    min-height: 64px;
    outline: none;
    color: var(--_fg);
    --_border-width: 0px;
    --_clip: padding-box;
  }

  /* AppBarButtonInnerBorder. */
  .base {
    position: absolute;
    inset: 6px 2px;
    border: var(--_border-width) solid;
    border-color: var(--_border-top) var(--_border-side) var(--_border-bottom);
    border-radius: var(--win-corner-radius-control);
    background-color: var(--_bg);
    background-clip: var(--_clip);
    transition: ${transition(['background-color'], 'faster', 'linear')};
    pointer-events: none;
  }
  :host(:state(compact)) .base {
    inset: 6px 2px 22px;
  }
  :host(:state(overflow)) .base {
    inset: 0 4px;
  }

  /* The ring lies 3px outside InnerBorder (FocusVisualMargin -3). */
  .focus-ring {
    inset: calc(-1 * var(--_border-width));
  }

  .icon {
    position: relative;
    display: block;
    flex: none;
    width: 16px;
    height: 16px;
    margin: 16px 0 2px;
    font: 16px/16px var(--win-font-family-icons);
    text-align: center;
    overflow: hidden;
  }
  .icon ::slotted(*) {
    display: block;
    width: 16px;
    height: 16px;
  }
  /* A Viewbox with nothing in it has no height. */
  :host(:not(:state(has-icon))) .icon {
    height: 0;
  }

  .label {
    position: relative;
    display: block;
    width: 100%;
    padding: 0 2px 8px;
    font: var(--win-type-caption);
    text-align: center;
    overflow-wrap: break-word;
  }
  .text {
    display: inline-block;
    max-width: 100%;
  }
  :host(:state(compact)) .label,
  :host(:state(label-collapsed)) .label {
    display: none;
  }

  .check,
  .accelerator {
    display: none;
  }

  /* LabelOnRight. */
  :host(:state(label-right)) {
    flex-direction: row;
    align-items: flex-start;
    width: auto;
    min-height: 48px;
  }
  :host(:state(label-right)) .icon {
    margin: 16px 0 10px;
    margin-inline-start: 12px;
  }
  :host(:state(label-right):not(:state(has-icon))) .icon {
    width: 0;
  }
  :host(:state(label-right)) .label {
    width: auto;
    padding: 16px 0 10px;
    padding-inline: 8px 12px;
    text-align: start;
    white-space: nowrap;
  }

  /* LabelCollapsed. */
  :host(:state(label-collapsed)) {
    min-height: 48px;
  }

  /* In the "..." menu. */
  :host(:state(overflow)) {
    display: flex;
    flex-direction: row;
    align-items: center;
    width: auto;
    min-height: 32px;
    --_label-start: 12px;
    --_icon-start: 12px;
  }
  :host(:state(overflow):state(icons)),
  :host(:state(overflow):state(checks)) {
    --_label-start: 38px;
  }
  :host(:state(overflow):state(checks)) {
    --_icon-start: 38px;
  }
  :host(:state(overflow):state(checks):state(icons)) {
    --_label-start: 76px;
  }
  :host(:state(overflow)) .icon {
    display: none;
    position: absolute;
    top: calc(50% - 8px);
    inset-inline-start: var(--_icon-start);
    margin: 0;
  }
  :host(:state(overflow):state(icons):state(has-icon)) .icon {
    display: block;
    height: 16px;
  }
  /* WinUI's text line is 19px; CSS lays 14px text in a 20px line, so the bottom padding gives up
     the extra pixel: the row is 32 tall, and the glyphs where WinUI puts them. */
  :host(:state(overflow)) .label {
    flex: 1 1 auto;
    width: auto;
    min-width: 0;
    padding: 5px 0 7px;
    padding-inline: var(--_label-start) 12px;
    font: var(--win-type-body);
    text-align: start;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: clip;
  }
  :host(:state(overflow):state(accelerators)) .accelerator {
    display: block;
    position: relative;
    flex: none;
    min-width: var(--_win-app-bar-accelerator-width, 0px);
    margin-inline: 24px 12px;
    font: var(--win-type-caption);
    color: var(--_accel-fg);
    text-align: start;
    white-space: nowrap;
  }

`;

const appBarButtonForcedColors = css`
  /* High contrast: WinUI's HighContrast AppBarButton brushes. */
  @media (forced-colors: active) {
    :host {
      forced-color-adjust: none;
      --_bg: transparent;
      --_fg: ButtonText;
      --_accel-fg: ButtonText;
      --_check-fg: ButtonText;
    }
    :host(:hover:not(:disabled)),
    :host(:active:not(:disabled)),
    :host(:state(pressed):not(:disabled)) {
      --_bg: Highlight;
      --_fg: HighlightText;
      --_accel-fg: HighlightText;
      --_check-fg: HighlightText;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host(:disabled) {
      --_bg: transparent;
      --_fg: GrayText;
      --_accel-fg: GrayText;
      --_check-fg: GrayText;
    }
  }
`;

export const appBarButtonStyles = [appBarButtonBox, buttonStates('app-bar-button'), appBarButtonForcedColors];

/**
 * The toggle's own rules on top of `appBarButtonStyles` (DefaultAppBarToggleButtonStyle).
 * BorderThickness 1 (AppBarToggleButtonBorderThemeThickness).
 *
 * In the bar, Checked is the accent fill, as on a ToggleButton:
 *
 *   Checked              AccentFillColorDefault   TextOnAccentFillColorPrimary    AccentControlElevationBorder
 *   CheckedPointerOver   AccentFillColorSecondary TextOnAccentFillColorPrimary    AccentControlElevationBorder
 *   CheckedPressed       AccentFillColorTertiary  TextOnAccentFillColorSecondary  transparent
 *   CheckedDisabled      AccentFillColorDisabled  TextOnAccentFillColorDisabled   transparent
 *
 * with BackgroundSizing OuterBorderEdge, so the fill runs under the border.
 *
 * In the menu a checked toggle shows the check glyph (U+E73E, 16px, 12 from the start) and keeps
 * the plain rows' fills. WinUI's OverflowChecked state still sets AccentControlElevationBorder on
 * InnerBorder, so a checked row at rest has the accent button's thin edge: the WinUI capture
 * shows it, and so does this.
 */
const appBarToggleButtonBox = css`
  :host {
    --_border-width: var(--win-stroke-width-default);
  }
  ${states(hostStates('[checked]:not(:state(overflow))'), {
    '--_bg': [
      'app-bar-toggle-button-background-checked',
      'accent-fill-color-default',
      'accent-fill-color-secondary',
      'accent-fill-color-tertiary',
      'accent-fill-color-disabled',
    ],
    '--_fg': [
      'app-bar-toggle-button-foreground-checked',
      'text-on-accent-fill-color-primary',
      'text-on-accent-fill-color-primary',
      'text-on-accent-fill-color-secondary',
      'text-on-accent-fill-color-disabled',
    ],
    '--_border': [
      'app-bar-toggle-button-border-brush-checked',
      ACCENT_CONTROL_ELEVATION,
      ACCENT_CONTROL_ELEVATION,
      NO_BORDER,
      NO_BORDER,
    ],
  })}
  :host([checked]:not(:state(overflow))) {
    --_clip: border-box;
  }
  /* Pressed, the fill stops inside the edge, as in the capture: 1px smaller all round. */
  :host([checked]:not(:state(overflow)):active:not(:disabled)),
  :host([checked]:not(:state(overflow)):state(pressed):not(:disabled)),
  :host([checked]:not(:state(overflow)):disabled) {
    --_clip: padding-box;
  }

  /* In the menu the row under the pointer, its label and its check mark have names of their own. */
  @media not (forced-colors: active) {
    ${states(hostStates(':state(overflow)'), {
      '--_bg': ['app-bar-toggle-button-background-high-light-overlay', '', 'subtle-fill-color-secondary', 'subtle-fill-color-tertiary', ''],
      '--_label-fg': ['app-bar-toggle-button-overflow-label-foreground', ...OVERFLOW_TEXT],
      '--_check-fg': ['app-bar-toggle-button-check-glyph-foreground', ...TEXT],
    })}
    ${states(hostStates('[checked]:state(overflow)'), {
      '--_bg': [
        'app-bar-toggle-button-background-high-light-overlay-checked',
        '',
        'subtle-fill-color-secondary',
        'subtle-fill-color-tertiary',
        '',
      ],
      '--_label-fg': ['app-bar-toggle-button-overflow-label-foreground-checked', ...OVERFLOW_TEXT],
      '--_check-fg': ['app-bar-toggle-button-overflow-label-foreground-checked', ...OVERFLOW_TEXT],
    })}
    :host(:state(overflow)) .label {
      color: var(--_label-fg, var(--_fg));
    }
  }

  /* OverflowChecked has the accent edge; OverflowCheckedPointerOver and Pressed do not. */
  ${states([':host([checked]:state(overflow):not(:disabled):not(:hover):not(:active):not(:state(pressed)))'], {
    '--_border': ['app-bar-toggle-button-border-brush-checked', ACCENT_CONTROL_ELEVATION],
  })}

  :host(:state(overflow):state(checks)) .check {
    display: block;
    position: absolute;
    top: calc(50% - 7px);
    inset-inline-start: 12px;
    width: 16px;
    height: 16px;
    font: 16px/16px var(--win-font-family-icons);
    color: var(--_check-fg);
    opacity: 0;
  }
  :host([checked]:state(overflow)) .check {
    opacity: 1;
  }

`;

const appBarToggleButtonForcedColors = css`
  @media (forced-colors: active) {
    /* AppBarToggleButtonBackground and BorderBrush in the HighContrast dictionary. */
    :host {
      --_bg: ButtonFace;
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
    }
    :host(:state(overflow)) {
      --_bg: transparent;
    }
    :host(:hover:not(:disabled)),
    :host(:active:not(:disabled)),
    :host(:state(pressed):not(:disabled)) {
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
    }
    :host(:disabled) {
      --_bg: Canvas;
      --_border-top: GrayText;
      --_border-side: GrayText;
      --_border-bottom: GrayText;
    }
    :host([checked]:not(:state(overflow))) {
      --_bg: Highlight;
      --_fg: HighlightText;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host([checked]:not(:state(overflow)):hover:not(:disabled)),
    :host([checked]:not(:state(overflow)):active:not(:disabled)),
    :host([checked]:not(:state(overflow)):state(pressed):not(:disabled)) {
      --_bg: HighlightText;
      --_fg: Highlight;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host([checked]:not(:state(overflow)):disabled) {
      --_bg: GrayText;
      --_fg: Canvas;
      --_border-top: GrayText;
      --_border-side: GrayText;
      --_border-bottom: GrayText;
    }
    :host([checked]:state(overflow):not(:disabled):not(:hover):not(:active):not(:state(pressed))) {
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
  }
`;

export const appBarToggleButtonStyles = [
  appBarButtonBox,
  buttonStates('app-bar-toggle-button'),
  appBarToggleButtonBox,
  appBarButtonForcedColors,
  appBarToggleButtonForcedColors,
];
