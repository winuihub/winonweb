import { css } from 'lit';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI SplitButtonStyle (generic.xaml, WinAppSDK WinUI 2.3.9). Two halves in one
 * rounded box:
 *
 *   RootGrid columns *(MinWidth 35), 1, 35      -> .primary (min 35 + a 1px divider), .secondary (35)
 *   PrimaryBackgroundGrid, Grid.ColumnSpan=2    -> .primary's fill, which runs under the divider
 *   DividerBackgroundGrid, 1 wide               -> .primary::before, full height (no border crosses it)
 *   PrimaryButtonBorder 1,1,0,1, radius 4,0,0,4 -> .primary::after, drawn over the content
 *   SecondaryButtonBorder 0,1,1,1, 0,4,4,0      -> .secondary::after
 *   PrimaryButton Padding = SplitButtonPadding  -> .primary padding 6 11 7 11, from the outer edge
 *   SecondaryButton Padding 0,0,12,0            -> the 12px chevron 12 from the right, centred
 *
 * The inner buttons have no border of their own: the borders are overlays, so the
 * fill runs under them (the Gallery's top edge is the border over the fill, 236 in
 * light, not over the page as on Button) and content can reach the outer edge (the
 * Gallery's 32px colour swatch with Padding 0 makes a 32px tall button). The fill's
 * corners have the token's own radius, as it has no border itself. From right to left
 * the halves change places.
 *
 * Each half paints from its own variables (`--_bg`, `--_fg`, `--_border-*`), so the
 * per-half states (PrimaryPointerOver, SecondaryPressed, ...) set them on that half.
 * FlyoutOpen and TouchPressed (a touch press, or Space / Enter held) press both.
 */
export const splitButtonStyles = css`
  :host {
    display: inline-block;
    vertical-align: middle;
    font-size: var(--win-control-font-size);
  }

  .base {
    position: relative;
    display: flex;
    align-items: stretch;
    width: 100%;
    height: 100%;
  }

  .base {
    outline: none;
  }
  .base:focus-visible > .focus-ring {
    box-shadow: var(--win-focus-ring);
    outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
    outline-offset: var(--win-focus-stroke-width-inner);
  }

  /* FocusVisualMargin -1: the ring's 3 cover 2 of the button, above its fill. */
  .focus-ring {
    inset: 2px;
    z-index: 1;
    border-radius: max(0px, calc(var(--win-corner-radius-control) - 1px));
  }

  .primary,
  .secondary {
    position: relative;
    display: flex;
    align-items: center;
    --_bg: var(--win-control-fill-color-default);
    --_border-top: var(--win-control-elevation-border-color-top);
    --_border-side: var(--win-control-elevation-border-color);
    --_border-bottom: var(--win-control-elevation-border-color-bottom);
    --_clip: border-box;
    background-color: var(--_bg);
    background-clip: var(--_clip);
    color: var(--_fg);
    transition: background-color var(--win-duration-faster) var(--win-easing-linear);
  }
  .primary::after,
  .secondary::after {
    content: '';
    position: absolute;
    inset: 0;
    border: var(--win-stroke-width-default) solid;
    border-color: var(--_border-top) var(--_border-side) var(--_border-bottom);
    pointer-events: none;
  }

  /*
   * The primary half's box is column 0 plus the divider column: its transparent end
   * border is the divider's place, under which the fill still runs. Content and the
   * border overlay stay inside column 0. Text counts 19 tall, as in DropDownButton:
   * the label's 20px line overlaps the bottom padding by 1, and element content (the
   * Gallery's swatch) gets that 1 back.
   */
  .primary {
    flex: 1 1 auto;
    justify-content: center;
    min-width: calc(35px + var(--win-stroke-width-default));
    padding: 6px 11px 7px;
    border-inline-end: var(--win-stroke-width-default) solid transparent;
    border-start-start-radius: var(--win-corner-radius-control);
    border-end-start-radius: var(--win-corner-radius-control);
    --_fg: var(--win-text-fill-color-primary);
  }
  .primary::after {
    border-inline-end-width: 0;
    border-start-start-radius: ${strokedRadius('control')};
    border-end-start-radius: ${strokedRadius('control')};
  }
  .primary::before {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    inset-inline-end: calc(-1 * var(--win-stroke-width-default));
    width: var(--win-stroke-width-default);
    background: var(--_divider, var(--win-control-stroke-color-default));
    pointer-events: none;
  }
  /* A ContentPresenter's text does not wrap (TextWrapping NoWrap). */
  .label {
    min-width: 0;
    margin-bottom: -1px;
    white-space: nowrap;
  }
  .label:empty {
    display: none;
  }
  .label ::slotted(*) {
    margin-bottom: 1px;
  }

  .secondary {
    flex: none;
    justify-content: flex-end;
    width: 35px;
    padding-inline-end: 12px;
    border-start-end-radius: var(--win-corner-radius-control);
    border-end-end-radius: var(--win-corner-radius-control);
    --_fg: var(--win-text-fill-color-secondary);
  }
  .secondary::after {
    border-inline-start-width: 0;
    border-start-end-radius: ${strokedRadius('control')};
    border-end-end-radius: ${strokedRadius('control')};
  }

  .chevron {
    flex: none;
    display: block;
    width: 12px;
    height: 12px;
    overflow: visible;
  }

  /* --- One half under the pointer (not with touch, not while the menu is open) ---- */

  :host(:not(:disabled):not(:state(open)):not(:state(dismissing)):not(:state(touch))) .primary:hover {
    --_bg: var(--win-control-fill-color-secondary);
  }
  :host(:not(:disabled):not(:state(open)):not(:state(dismissing)):not(:state(touch))) .primary:active {
    --_bg: var(--win-control-fill-color-tertiary);
    --_fg: var(--win-text-fill-color-secondary);
    --_border-top: var(--win-control-stroke-color-default);
    --_border-side: var(--win-control-stroke-color-default);
    --_border-bottom: var(--win-control-stroke-color-default);
  }
  :host(:not(:disabled):not(:state(open)):not(:state(dismissing)):not(:state(touch))) .secondary:hover {
    --_bg: var(--win-control-fill-color-secondary);
    --_fg: var(--win-text-fill-color-primary);
  }
  :host(:not(:disabled):not(:state(open)):not(:state(dismissing)):not(:state(touch))) .secondary:active {
    --_bg: var(--win-control-fill-color-tertiary);
    --_fg: var(--win-text-fill-color-tertiary);
    --_border-top: var(--win-control-stroke-color-default);
    --_border-side: var(--win-control-stroke-color-default);
    --_border-bottom: var(--win-control-stroke-color-default);
  }

  /* --- Both halves: FlyoutOpen, TouchPressed -------------------------------------- */

  :host(:state(open):not(:disabled)) :is(.primary, .secondary),
  :host(:state(pressed):not(:disabled)) :is(.primary, .secondary),
  :host(:state(touch-pressed):not(:disabled)) :is(.primary, .secondary) {
    --_bg: var(--win-control-fill-color-tertiary);
    --_border-top: var(--win-control-stroke-color-default);
    --_border-side: var(--win-control-stroke-color-default);
    --_border-bottom: var(--win-control-stroke-color-default);
  }
  :host(:state(open):not(:disabled)) .primary,
  :host(:state(pressed):not(:disabled)) .primary,
  :host(:state(touch-pressed):not(:disabled)) .primary {
    --_fg: var(--win-text-fill-color-secondary);
  }
  :host(:state(open):not(:disabled)) .secondary,
  :host(:state(pressed):not(:disabled)) .secondary,
  :host(:state(touch-pressed):not(:disabled)) .secondary {
    --_fg: var(--win-text-fill-color-tertiary);
  }

  /*
   * Disabled: the outer fills go transparent and each inner button's own RootGrid takes
   * ControlFillColorDisabled, so the divider column has no fill under it.
   */
  :host(:disabled) :is(.primary, .secondary) {
    --_bg: var(--win-control-fill-color-disabled);
    --_fg: var(--win-text-fill-color-disabled);
    --_border-top: var(--win-control-stroke-color-default);
    --_border-side: var(--win-control-stroke-color-default);
    --_border-bottom: var(--win-control-stroke-color-default);
  }
  :host(:disabled) .primary {
    --_clip: padding-box;
  }

  /* --- High contrast -------------------------------------------------------------- */

  @media (forced-colors: active) {
    .base {
      forced-color-adjust: none;
    }
    .primary,
    .secondary {
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
      --_divider: GrayText;
    }
    :host(:not(:disabled):not(:state(open)):not(:state(dismissing)):not(:state(touch))) :is(.primary, .secondary):hover {
      --_bg: HighlightText;
      --_fg: Highlight;
    }
    :host(:not(:disabled):not(:state(open)):not(:state(dismissing)):not(:state(touch))) :is(.primary, .secondary):active,
    :host(:state(open):not(:disabled)) :is(.primary, .secondary),
    :host(:state(pressed):not(:disabled)) :is(.primary, .secondary),
    :host(:state(touch-pressed):not(:disabled)) :is(.primary, .secondary) {
      --_bg: HighlightText;
      --_fg: Highlight;
      --_border-top: HighlightText;
      --_border-side: HighlightText;
      --_border-bottom: HighlightText;
    }
    :host(:disabled) :is(.primary, .secondary) {
      --_bg: Canvas;
      --_fg: GrayText;
      --_border-top: GrayText;
      --_border-side: GrayText;
      --_border-bottom: GrayText;
    }
  }
`;
