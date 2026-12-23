import { css, type CSSResult } from 'lit';
import { CONTROL_ELEVATION, brush, states } from './brushes.js';
import { strokedRadius } from './styles.js';

/**
 * WinUI DefaultDatePickerStyle and the TimePicker style, with their flyouts
 * (DefaultDatePickerFlyoutPresenterStyle, DefaultLoopingSelectorStyle, LoopingSelectorItem,
 * DateTimePickerFlyoutButtonStyle), generic.xaml of WinAppSDK WinUI 2.3.9. Measured in captures of
 * WinUI 3 at 2x (reference store, controls/DatePicker and controls/TimePicker).
 *
 * Button: 30 high (a 28 row of fields and the 1px border), MinWidth 296 (TimePicker 242), MaxWidth 456,
 * ControlFillColorDefault on the elevation border, CornerRadius 4. Fields: DatePickerHostPadding 0,3,0,6
 * and the month's 9,3,0,6 with Margin 1,0,0,0; a 1px ControlStrokeColorDefault between them. Without a
 * value the text is TextFillColorSecondary. Header: DatePickerTopHeaderMargin 0,0,0,4.
 *
 *   rest      ControlFillColorDefault    elevation border           TextFillColorPrimary
 *   hover     ControlFillColorSecondary  elevation border           TextFillColorPrimary
 *   pressed   ControlFillColorTertiary   ControlStrokeColorDefault  TextFillColorSecondary
 *   disabled  ControlFillColorDisabled   ControlStrokeColorDefault  TextFillColorDisabled
 *
 * Flyout: as wide as the button, 398 high, acrylic with a 1px SurfaceStrokeColorFlyout and
 * ControlCornerRadius 4. Rows of 40; the middle one under a 40 high AccentFillColorDefault band, inset 4,
 * whose text is TextOnAccentFillColorPrimary (MonochromaticOverlayPresenter): here a second copy of the
 * rows, clipped to the band. A row's Root has Margin 4,2,4,2 and CornerRadius 4: SubtleFillColorSecondary
 * on hover, SubtleFillColorTertiary and TextFillColorSecondary pressed. The selected row's ContentPresenter
 * (Margin 2,0,2,0) has SubtleFillColorSecondary, which the overlay turns into the text's color at that alpha.
 * Columns are DividerStrokeColorDefault apart. Under the mouse a column shows its 34 high up and down
 * buttons, glyphs of 8 in TextFillColorSecondary (hover TextFillColorPrimary, pressed scaled 0.875).
 * Accept and Dismiss: a 41 high row under a 1px divider, buttons with Margin 4,4,2,4 and 2,4,4,4, glyphs of
 * 16, SubtleFillColorSecondary on hover and SubtleFillColorTertiary pressed.
 */
export const pickerStyles = (picker: 'date-picker' | 'time-picker'): CSSResult[] => [
  css`
    /* Not focusRingStyles: the host matches :focus-visible while a column has focus. */
    .focus-ring {
      position: absolute;
      pointer-events: none;
      border-radius: calc(var(--win-corner-radius-control) + 1px);
    }

    :host {
      display: inline-flex;
      flex-direction: column;
      vertical-align: top;
      max-width: 456px;
    }

    .header {
      margin: 0 0 var(--win-space-4);
      color: var(--_header);
      overflow-wrap: anywhere;
    }
    .header[hidden] {
      display: none;
    }

    .field {
      display: flex;
    }

    .base {
      position: relative;
      flex: 1 1 auto;
      display: flex;
      min-width: 0;
      border: var(--win-stroke-width-default) solid;
      border-color: var(--_border-top) var(--_border-side) var(--_border-bottom);
      border-radius: ${strokedRadius('control')};
      background: var(--_bg) padding-box;
      color: var(--_fg);
      outline: none;
    }
    .base.empty {
      --_fg: ${brush(`${picker}-button-foreground-default`, 'text-fill-color-secondary')};
    }
    .base .focus-ring {
      inset: -1px;
    }
    .base:focus-visible .focus-ring {
      box-shadow: var(--win-focus-ring);
      outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
      outline-offset: var(--win-focus-stroke-width-inner);
    }

    .cell {
      min-width: 0;
      height: 28px;
      padding-top: 4px;
      overflow: hidden;
      line-height: 1.330078em;
      white-space: nowrap;
      text-align: center;
    }
    /* WinUI's month is a TextBlock with a margin of 1 and a padding of 9 in a 132* column. Padding
       here would widen the column, as a flex item's padding comes on top of its share. */
    .cell.start {
      text-indent: 10px;
      text-align: start;
    }
    .spacer {
      flex: none;
      width: 1px;
      background: var(--_spacer);
    }

    /* --- States ---------------------------------------------------------------- */

    ${states([':host', ':host(:not(:disabled)) .base:hover', ':host(:state(pressed):not(:disabled)) .base', ':host(:disabled)'], {
      '--_bg': [
        `${picker}-button-background`,
        'control-fill-color-default',
        'control-fill-color-secondary',
        'control-fill-color-tertiary',
        'control-fill-color-disabled',
      ],
      '--_fg': [
        `${picker}-button-foreground`,
        'text-fill-color-primary',
        '',
        'text-fill-color-secondary',
        'text-fill-color-disabled',
      ],
      '--_border': [
        `${picker}-button-border-brush`,
        CONTROL_ELEVATION,
        CONTROL_ELEVATION,
        'control-stroke-color-default',
        'control-stroke-color-default',
      ],
      '--_spacer': [`${picker}-spacer-fill`, 'control-stroke-color-default', '', '', 'control-stroke-color-default'],
      '--_header': [`${picker}-header-foreground`, 'text-fill-color-primary', '', '', 'text-fill-color-disabled'],
    })}
    .base:not(.empty):hover {
      --_fg: ${brush(`${picker}-button-foreground-pointer-over`, 'text-fill-color-primary')};
    }
    :host(:disabled) .base {
      --_fg: ${brush(`${picker}-button-foreground-disabled`, 'text-fill-color-disabled')};
    }

    /* --- Flyout ---------------------------------------------------------------- */

    .popup {
      position: fixed;
      inset: auto;
      margin: 0;
      padding: 0;
      overflow: hidden;
      border: var(--win-stroke-width-default) solid ${brush(`${picker}-flyout-presenter-border-brush`, 'surface-stroke-color-flyout')};
      border-radius: ${strokedRadius('control')};
      background: ${brush(`${picker}-flyout-presenter-background`, 'acrylic-background-fill-color-default-fallback')} padding-box;
      box-shadow: var(--win-elevation-flyout);
      color: ${brush('looping-selector-item-foreground', 'text-fill-color-primary')};
      font: var(--win-type-body);
      z-index: 2147483647;
      --_step-bg: ${brush('looping-selector-up-down-button-background', 'acrylic-background-fill-color-default-fallback')};
    }
    .popup:not(.open) {
      display: none;
    }
    .popup.open {
      display: flex;
      flex-direction: column;
      animation: win-picker-open var(--win-duration-normal) var(--win-easing-fast-out-slow-in);
    }
    @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
      .popup {
        background-color: ${brush(`${picker}-flyout-presenter-background`, 'acrylic-background-fill-color-default')};
        -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
        backdrop-filter: var(--win-acrylic-backdrop-filter);
      }
    }
    /* --_split-top / --_split-bottom: the highlighted band, set when opening. */
    @keyframes win-picker-open {
      from {
        opacity: 0;
        clip-path: inset(var(--_split-top, 0) 0 var(--_split-bottom, 0) 0);
      }
      to {
        opacity: 1;
        clip-path: inset(0 0 0 0);
      }
    }

    .columns {
      position: relative;
      flex: 1 1 auto;
      display: flex;
      min-height: 0;
      isolation: isolate;
    }
    .band {
      position: absolute;
      inset-inline: 4px;
      top: calc(50% - 20px);
      height: 40px;
      border-radius: var(--win-corner-radius-control);
      background: ${brush(`${picker}-flyout-presenter-highlight-fill`, 'accent-aa-fill-color-default')};
      z-index: 1;
      pointer-events: none;
    }
    .divider {
      flex: none;
      width: 1px;
      background: ${brush(`${picker}-flyout-presenter-spacer-fill`, 'divider-stroke-color-default')};
      z-index: 3;
    }

    .column {
      position: relative;
      min-width: 0;
      outline: none;
      touch-action: none;
    }
    .rows {
      position: absolute;
      inset: 0;
      overflow: hidden;
      pointer-events: none;
    }
    .rows:not(.on-accent) {
      pointer-events: auto;
    }
    .rows.on-accent {
      clip-path: inset(calc(50% - 20px) 0 calc(50% - 20px) 0);
      color: ${brush(`${picker}-flyout-presenter-highlight-foreground-color`, 'text-on-accent-aa-fill-color-primary')};
      z-index: 2;
    }
    .row {
      position: absolute;
      inset-inline: 0;
      top: calc(50% - 20px);
      height: 40px;
      white-space: nowrap;
    }
    .content {
      position: absolute;
      inset: 2px 4px;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      padding: 8px 2px 0;
      border-radius: var(--win-corner-radius-control);
      line-height: 1.330078em;
      overflow: hidden;
    }
    .start .content {
      justify-content: flex-start;
      padding-inline-start: 11px;
    }
    .rows:not(.on-accent) .row:hover .content {
      background: ${brush('looping-selector-item-background-pointer-over', 'subtle-fill-color-secondary')};
      color: ${brush('looping-selector-item-foreground-pointer-over', 'text-fill-color-primary')};
    }
    .rows:not(.on-accent) .row:active .content {
      background: ${brush('looping-selector-item-background-pressed', 'subtle-fill-color-tertiary')};
      color: ${brush('looping-selector-item-foreground-pressed', 'text-fill-color-secondary')};
    }
    /* The selected item's SubtleFillColorSecondary, recoloured by the overlay: white or black at its alpha. */
    .on-accent .row.current .content {
      inset-inline: 6px;
      border-radius: 0;
      padding-inline: 0;
      background: light-dark(rgb(255 255 255 / 0.035), rgb(0 0 0 / 0.059));
    }
    .start .on-accent .row.current .content {
      padding-inline-start: 9px;
    }

    .step {
      position: absolute;
      inset-inline: 0;
      height: 34px;
      display: none;
      align-items: center;
      justify-content: center;
      background: var(--_step-bg);
      color: ${brush('looping-selector-up-down-button-foreground', 'text-fill-color-secondary')};
      font: 8px/8px var(--win-font-family-icons);
      z-index: 0;
    }
    .step.up {
      top: 0;
    }
    .step.down {
      bottom: 0;
    }
    @media (hover: hover) {
      .column:hover .step {
        display: flex;
      }
    }
    .step:hover {
      color: ${brush('looping-selector-up-down-button-foreground-pointer-over', 'text-fill-color-primary')};
    }
    .step.pressed {
      color: ${brush('looping-selector-up-down-button-foreground-pressed', 'text-fill-color-primary')};
      scale: 0.875;
    }

    .column .focus-ring {
      inset: 3px;
      border-radius: calc(var(--win-corner-radius-control) - 2px);
      z-index: 4;
    }
    .column:focus-visible .focus-ring,
    .action:focus-visible .focus-ring {
      box-shadow: var(--win-focus-ring);
      outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer);
      outline-offset: var(--win-focus-stroke-width-inner);
    }

    .actions {
      flex: none;
      display: flex;
      height: 41px;
      border-top: 1px solid ${brush(`${picker}-flyout-presenter-spacer-fill`, 'divider-stroke-color-default')};
    }
    .action {
      position: relative;
      flex: 1 1 0;
      min-width: 0;
      margin: 4px 2px 3px 4px;
      padding: 0;
      border: none;
      border-radius: var(--win-corner-radius-control);
      background: ${brush('date-time-picker-flyout-button-background', 'subtle-fill-color-transparent')};
      color: var(--win-text-fill-color-primary);
      font: 16px/16px var(--win-font-family-icons);
      outline: none;
    }
    .action + .action {
      margin-inline: 2px 4px;
    }
    .action:hover {
      background: ${brush('date-time-picker-flyout-button-background-pointer-over', 'subtle-fill-color-secondary')};
      color: ${brush('date-time-picker-flyout-button-foreground-pointer-over', 'text-fill-color-primary')};
    }
    .action:active {
      background: ${brush('date-time-picker-flyout-button-background-pressed', 'subtle-fill-color-tertiary')};
      color: ${brush('date-time-picker-flyout-button-foreground-pressed', 'text-fill-color-primary')};
    }
    .action .focus-ring {
      inset: 3px;
      border-radius: calc(var(--win-corner-radius-control) - 2px);
    }

    /* High contrast: WinUI's HighContrast picker brushes. */
    @media (forced-colors: active) {
      .base,
      .popup {
        forced-color-adjust: none;
      }
      :host {
        --_bg: ButtonFace;
        --_fg: ButtonText;
        --_border-top: ButtonText;
        --_border-side: ButtonText;
        --_border-bottom: ButtonText;
        --_spacer: ButtonText;
      }
      .base.empty {
        --_fg: ButtonText;
      }
      :host(:not(:disabled)) .base:hover {
        --_bg: HighlightText;
        --_fg: Highlight;
        --_border-top: Highlight;
        --_border-side: Highlight;
        --_border-bottom: Highlight;
      }
      :host(:state(pressed):not(:disabled)) .base {
        --_bg: Canvas;
        --_fg: Highlight;
        --_border-top: Highlight;
        --_border-side: Highlight;
        --_border-bottom: Highlight;
      }
      :host(:disabled) {
        --_bg: Canvas;
        --_fg: GrayText;
        --_border-top: GrayText;
        --_border-side: GrayText;
        --_border-bottom: GrayText;
        --_spacer: GrayText;
        --_header: GrayText;
      }
      :host(:disabled) .base.empty {
        --_fg: GrayText;
      }
      .popup {
        background: Canvas;
        border-color: CanvasText;
        box-shadow: none;
        color: ButtonText;
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        --_step-bg: Canvas;
      }
      .band {
        background: Highlight;
      }
      .rows.on-accent {
        color: HighlightText;
      }
      .on-accent .row.current .content {
        background: Highlight;
      }
      .divider {
        background: CanvasText;
      }
      .rows:not(.on-accent) .row:hover .content {
        background: Highlight;
        color: HighlightText;
      }
      .step {
        color: ButtonText;
      }
      .step:hover,
      .step.pressed {
        background: Highlight;
        color: HighlightText;
      }
      .actions {
        border-top-color: CanvasText;
      }
      .action {
        background: Canvas;
        color: ButtonText;
      }
      .action:hover {
        background: HighlightText;
        color: Highlight;
      }
      .action:active {
        background: Canvas;
        color: Highlight;
      }
      .base:focus-visible .focus-ring,
      .column:focus-visible .focus-ring,
      .action:focus-visible .focus-ring {
        outline-color: Highlight;
      }
    }
  `,
];
