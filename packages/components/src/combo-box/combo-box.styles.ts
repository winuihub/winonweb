import { css } from 'lit';
import { CONTROL_ELEVATION, brush, states } from '../base/brushes.js';
import { innerRadius, popupRing, strokedRadius } from '../base/styles.js';

/**
 * WinUI DefaultComboBoxStyle (generic.xaml, WinAppSDK WinUI 2.3.9), non-editable.
 *
 * Closed box: Button's fill and elevation border (ControlFillColorDefault,
 * ControlElevationBorderBrush), BorderThickness 1, CornerRadius 4, MinHeight 32 (the
 * glyph's ComboBoxMinHeight), MinWidth 64. Columns * and 38. ContentPresenter Margin is
 * ComboBoxPadding 12,5,0,7 measured from the outer edge and vertically centred: 5 + 19
 * + 7 = 31 in a 32 row puts the line at 5.5 (Gallery: placeholder cap top 10.5 DIP down).
 * Here the 20px line sits at 1 + 4.5. Chevron U+E70D, 12 x 12, 14 from the right edge,
 * TextFillColorSecondary.
 *
 *   rest      ControlFillColorDefault    elevation border     TextFillColorPrimary
 *   hover     ControlFillColorSecondary  elevation border     TextFillColorPrimary
 *   pressed   ControlFillColorTertiary   ControlStrokeColorDefault  TextFillColorSecondary
 *   disabled  ControlFillColorDisabled   ControlStrokeColorDefault  TextFillColorDisabled
 *   placeholder TextFillColorSecondary (pressed: Tertiary)
 *
 * Keyboard focus is the template's own HighlightBackground, not the system visual: a
 * 2px FocusStrokeColorOuter ring at Margin -4 (CornerRadius 7) whose ControlFillColorDefault
 * fill shows through the 2px gap, plus the accent pill (ComboBoxItemPill, Margin 1,0,0,0).
 *
 * Header: LineHeight 20 is set on the presenter, so ComboBoxTopHeaderMargin's 8 stays 8,
 * and its glyphs sit half a DIP above where CSS centres them in a 20px line (Gallery 2x,
 * ink centroid 0.98 device px higher): the header is nudged up without moving the box.
 *
 * Drop-down: ComboBoxDropDownBackground acrylic (fallback #F9F9F9 / #2C2C2C), 1px
 * SurfaceStrokeColorFlyout, OverlayCornerRadius 8, ItemsPresenter Margin 0,4,
 * MaxDropDownHeight 504, as wide as the box at least. Opens with a 250ms fade, spline
 * 0,0,0,1 (OverlayOpeningAnimation) while it unfolds from the selected item
 * (SplitOpenThemeAnimation).
 *
 * Editable (IsEditable): the ContentPresenter shows the choice until the box has focus; then
 * the EditableText TextBox (ComboBoxTextBoxStyle) covers the whole box: TextControlBackgroundFocused,
 * the text control's elevation border with a 2px accent bottom edge, Padding ComboBoxEditableTextPadding
 * 11,5,38,6 inside the border, no focus ring and no pill. DropDownOverlay is a 30 wide Border with
 * Margin 4 and CornerRadius 4 behind the glyph: SubtleFillColorSecondary on hover, SubtleFillColorTertiary
 * pressed, ControlAltFillColorQuarternary pressed while the text box has focus. The list opens right
 * below the box (half a DIP over its edge), at least as wide, up to 15 items, and the corners where they
 * meet are square.
 */
export const comboBoxStyles = css`
  :host {
    display: inline-flex;
    flex-direction: column;
    vertical-align: top;
    min-width: 64px;
  }

  .header {
    position: relative;
    top: -0.5px;
    margin: 0 0 var(--win-space-8);
    color: var(--_header);
    overflow-wrap: anywhere;
  }
  /* DescriptionPresenter has no margin: the text starts at the box's bottom edge, and its line, the
     TextBlock's own 18.6, is laid out as 19 (capture app, ecb_a0_rest). */
  .description {
    margin-top: 0;
    line-height: 19px;
    color: light-dark(#00000099, #ffffff99);
    overflow-wrap: anywhere;
  }
  .header[hidden],
  .description[hidden] {
    display: none;
  }

  .field {
    position: relative;
    display: flex;
    isolation: isolate;
  }

  /* HighlightBackground: drawn behind the box (z-index -1), so its fill tints the
     translucent box as in WinUI, where it precedes the Background border. */
  .focus-ring {
    z-index: -1;
    inset: -4px;
    border: 2px solid transparent;
    border-radius: 7px;
    visibility: hidden;
  }
  .base:focus-visible ~ .focus-ring {
    visibility: visible;
    border-color: ${brush('combo-box-background-border-brush-focused', 'focus-stroke-color-outer')};
    background: ${brush('combo-box-background-focused', 'control-fill-color-default')} padding-box;
  }

  .base {
    position: relative;
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    min-width: 0;
    min-height: var(--win-control-min-height);
    border: var(--win-stroke-width-default) solid;
    border-color: var(--_border-top) var(--_border-side) var(--_border-bottom);
    border-radius: ${strokedRadius('control')};
    background: var(--_bg) padding-box;
    color: var(--_fg);
    outline: none;
  }

  /* Every label stacked in one cell: the box is as wide as the widest, like <select>. */
  .content {
    flex: 1 1 auto;
    display: grid;
    min-width: 0;
    padding-block: 4.5px 5.5px;
    padding-inline-start: 11px;
    white-space: nowrap;
  }
  .content > span {
    grid-area: 1 / 1;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .content > .sizer {
    visibility: hidden;
    height: 0;
  }
  .content > .placeholder {
    color: var(--_placeholder);
  }

  .chevron {
    flex: none;
    width: 12px;
    height: 12px;
    margin-inline: 12px 13px;
    font: 12px/12px var(--win-font-family-icons);
    text-align: center;
    color: var(--_glyph);
  }

  .pill {
    position: absolute;
    top: 50%;
    inset-inline-start: 0;
    width: 3px;
    height: 16px;
    border-radius: 1.5px;
    background-color: ${brush('combo-box-item-pill-fill-brush', 'accent-fill-color-default')};
    translate: 0 -50%;
    opacity: 0;
  }
  .base:focus-visible .pill {
    opacity: 1;
  }

  /* --- States ---------------------------------------------------------------- */

  ${states([':host', ':host(:not(:disabled)) .base:hover', ':host(:state(pressed):not(:disabled)) .base', ':host(:disabled)'], {
    '--_bg': [
      'combo-box-background',
      'control-fill-color-default',
      'control-fill-color-secondary',
      'control-fill-color-tertiary',
      'control-fill-color-disabled',
    ],
    '--_fg': [
      'combo-box-foreground',
      'text-fill-color-primary',
      'text-fill-color-primary',
      'text-fill-color-secondary',
      'text-fill-color-disabled',
    ],
    '--_placeholder': [
      'combo-box-place-holder-foreground',
      'text-fill-color-secondary',
      'text-fill-color-secondary',
      'text-fill-color-tertiary',
      'text-fill-color-disabled',
    ],
    '--_border': [
      'combo-box-border-brush',
      CONTROL_ELEVATION,
      CONTROL_ELEVATION,
      'control-stroke-color-default',
      'control-stroke-color-default',
    ],
    '--_glyph': ['combo-box-drop-down-glyph-foreground', 'text-fill-color-secondary', '', '', 'text-fill-color-disabled'],
    '--_header': ['combo-box-header-foreground', 'text-fill-color-primary', '', '', 'text-fill-color-disabled'],
  })}

  /* --- Editable -------------------------------------------------------------- */

  /* The text box covers the box, and shows only while it has focus: until then the content
     presenter shows the choice, as WinUI's 0 x 0 TextBox leaves it. */
  .input {
    position: absolute;
    z-index: 1;
    inset: 0;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    margin: 0;
    padding: 5px 38px 6px 11px;
    border: 0;
    border-radius: inherit;
    outline: none;
    background: transparent;
    color: var(--_fg);
    /* WinUI's TextBox draws text with its own engine, in the Small optical size, half a DIP up
       (see the text box's styles). */
    top: -0.5px;
    font: inherit;
    font-family: var(--win-font-family-small);
    caret-color: currentColor;
    text-overflow: ellipsis;
    opacity: 0;
    cursor: default;
  }
  /* WinUI's TextBox reads the direction from the text (TextReadingOrder DetectFromContent): Latin
     text starts on the left in a right-to-left box too. Its padding follows the box. */
  .base:dir(rtl) .input {
    padding: 5px 11px 6px 38px;
  }
  .input::placeholder {
    color: transparent;
    opacity: 0;
  }
  .input::selection {
    background-color: ${brush('text-control-selection-highlight-color', 'accent-fill-color-selected-text-background')};
    color: var(--win-text-on-accent-fill-color-selected-text);
  }
  :host(:state(editing)) .input {
    opacity: 1;
    cursor: text;
  }
  /* While editing, the placeholder (PlaceholderTextContentPresenter, half a DIP lower than the
     content presenter's) shows only when the text box is empty. */
  :host(:state(editing)) .content {
    translate: 0 0.5px;
  }
  :host(:state(editing)) .content > .value,
  :host(:state(editing)) .input:not(:placeholder-shown) ~ .content > .placeholder {
    visibility: hidden;
  }
  .content > .placeholder.behind {
    visibility: hidden;
  }
  :host(:state(editing)) .input:placeholder-shown ~ .content > .placeholder.behind {
    visibility: visible;
  }

  :host(:state(editing)) .base,
  :host(:state(editing):not(:disabled)) .base:hover {
    /* ComboBoxTextBoxStyle: the brushes of a TextBox. */
    --_bg: ${brush('text-control-background-focused', 'control-fill-color-input-active')};
    --_fg: ${brush('text-control-foreground-focused', 'text-fill-color-primary')};
    --_placeholder: ${brush('text-control-placeholder-foreground-focused', 'text-fill-color-secondary')};
    --_glyph: ${brush('combo-box-editable-drop-down-glyph-foreground', 'text-fill-color-secondary')};
    --_line: ${brush('text-control-border-brush-focused', 'text-control-elevation-border-color-focused-bottom')};
    border-color: ${brush('text-control-border-brush-focused', 'text-control-elevation-border-color')};
    border-bottom-color: transparent;
    background:
      linear-gradient(var(--_line), var(--_line)) 0 100% / 100% calc(2 * var(--win-stroke-width-default)) no-repeat border-box,
      var(--_bg) padding-box;
  }

  .overlay {
    position: absolute;
    z-index: 2;
    inset-block: 3px;
    inset-inline-end: 3px;
    width: 30px;
    border-radius: ${strokedRadius('control')};
  }
  .chevron {
    position: relative;
    z-index: 3;
    pointer-events: none;
  }
  :host(:not(:disabled)) .overlay:hover {
    background-color: ${brush('combo-box-drop-down-background-pointer-over', 'subtle-fill-color-secondary')};
  }
  :host(:state(overlay-pressed):not(:disabled)) .overlay {
    background-color: ${brush('combo-box-drop-down-background-pointer-pressed', 'subtle-fill-color-tertiary')};
  }
  :host(:state(overlay-pressed):state(editing):not(:disabled)) .overlay {
    background-color: ${brush('combo-box-focused-drop-down-background-pointer-pressed', 'control-alt-fill-color-quarternary')};
  }

  /* The list against the box: the corners where they meet are square. */
  :host(:state(open-down)) .base {
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }
  :host(:state(open-up)) .base {
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }
  /* WinUI's box covers the first half DIP of the list's border: only half of it shows. */
  .popup.down {
    margin-top: 0;
    border-top: calc(var(--win-stroke-width-default) / 2) solid ${brush('combo-box-drop-down-border-brush', 'surface-stroke-color-flyout')};
    clip-path: inset(0 -32px -32px -32px); /* nor does the shadow lie over the box */
    --_edge-top: 0px;
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }
  .popup.up {
    margin-bottom: 0;
    border-bottom: calc(var(--win-stroke-width-default) / 2) solid ${brush('combo-box-drop-down-border-brush', 'surface-stroke-color-flyout')};
    clip-path: inset(-32px -32px 0 -32px);
    --_edge-bottom: 0px;
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }

  /* --- Drop-down ------------------------------------------------------------- */

  .popup {
    position: fixed;
    inset: auto;
    --_border: var(--win-stroke-width-default);
    margin: var(--_border);
    padding: 4px 0;
    width: max-content;
    max-width: calc(100vw - 2 * var(--_border));
    overflow: hidden auto;
    overscroll-behavior: contain;
    border: 0;
    border-radius: ${innerRadius('overlay')};
    background: ${brush('combo-box-drop-down-background', 'acrylic-in-app-fill-color-default-fallback')} padding-box;
    box-shadow: ${popupRing(brush('combo-box-drop-down-border-brush', 'surface-stroke-color-flyout'))};
    color: ${brush('combo-box-drop-down-foreground', 'text-fill-color-primary')};
    font: var(--win-type-body);
    z-index: 2147483647;
  }
  .popup:not(.open) {
    display: none;
  }
  /* A flex column: the items' 2px margins must not collapse (WinUI's 4px gap). */
  .popup.open {
    display: flex;
    flex-direction: column;
    animation: win-combo-box-open var(--win-duration-normal) var(--win-easing-fast-out-slow-in);
  }
  .popup ::slotted(*) {
    flex: none;
  }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .popup {
      background-color: ${brush('combo-box-drop-down-background', 'acrylic-in-app-fill-color-default')};
      -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
      backdrop-filter: var(--win-acrylic-backdrop-filter);
    }
  }
  /* --_split-top / --_split-bottom: the selected item's band, set when opening. */
  @keyframes win-combo-box-open {
    from {
      opacity: 0;
      clip-path: inset(calc(var(--_split-top, 0px) - 1px) -1px calc(var(--_split-bottom, 0px) - 1px) -1px round ${strokedRadius('overlay')});
    }
    to {
      opacity: 1;
      clip-path: inset(var(--_edge-top, -1px) -1px var(--_edge-bottom, -1px) -1px round ${strokedRadius('overlay')});
    }
  }

  /* High contrast: WinUI's HighContrast ComboBox brushes. */
  @media (forced-colors: active) {
    .base,
    .focus-ring,
    .popup {
      forced-color-adjust: none;
    }
    :host {
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_placeholder: CanvasText;
      --_glyph: ButtonText;
      --_border-top: ButtonText;
      --_border-side: ButtonText;
      --_border-bottom: ButtonText;
    }
    :host(:not(:disabled)) .base:hover {
      --_bg: Canvas;
      --_fg: ButtonText;
      --_placeholder: CanvasText;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host(:state(pressed):not(:disabled)) .base {
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_placeholder: CanvasText;
      --_border-top: Highlight;
      --_border-side: Highlight;
      --_border-bottom: Highlight;
    }
    :host(:disabled) {
      --_bg: ButtonFace;
      --_fg: GrayText;
      --_placeholder: GrayText;
      --_glyph: GrayText;
      --_border-top: GrayText;
      --_border-side: GrayText;
      --_border-bottom: GrayText;
      --_header: GrayText;
    }
    .base:focus-visible ~ .focus-ring {
      border-color: Highlight;
      background-color: Highlight;
    }
    /* The text box: ComboBoxTextBoxStyle's HighContrast brushes, as on a TextBox. */
    :host(:state(editing)) .base,
    :host(:state(editing):not(:disabled)) .base:hover {
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_placeholder: ButtonText;
      --_glyph: ButtonText;
      border-color: Highlight;
      background: var(--_bg) padding-box;
      box-shadow: inset 0 0 0 1px Highlight;
    }
    .input::selection {
      background-color: Highlight;
      color: HighlightText;
    }
    :host(:not(:disabled)) .overlay:hover {
      background-color: Canvas;
    }
    :host(:state(overlay-pressed):not(:disabled)) .overlay,
    :host(:state(overlay-pressed):state(editing):not(:disabled)) .overlay {
      background-color: ButtonFace;
    }
    .pill {
      background-color: Highlight;
    }
    .popup {
      margin: 0;
      max-width: 100vw;
      background: ButtonFace;
      border: var(--_border) solid ButtonText;
      border-radius: ${strokedRadius('overlay')};
      box-shadow: none;
      color: ButtonText;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
    .popup.down {
      border-top-color: ButtonText;
    }
    .popup.up {
      border-bottom-color: ButtonText;
    }
  }
`;
