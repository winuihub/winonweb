import { css } from 'lit';
import { brush } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI DefaultTextBoxStyle (generic.xaml, WinAppSDK WinUI 2.3.9).
 *
 * BorderElement: MinWidth 64, MinHeight 32, BorderThickness 1, CornerRadius 4,
 * InnerBorderEdge fill. ContentElement: Padding 10,5,6,6 (TextControlThemePadding; the
 * token takes 1px off the bottom for the 20px CSS line box).
 *
 *   Background   ControlFillColor{Default|Secondary (hover)|InputActive (focus)|Disabled}
 *   BorderBrush  TextControlElevationBorder: ControlStrokeColorDefault, with a
 *                ControlStrongStrokeColorDefault bottom row; focused, the bottom becomes
 *                2px of accent (TextControlBorderThemeThicknessFocused 1,1,1,2) without
 *                moving the text; disabled, ControlStrokeColorDefault all round.
 *   Foreground   TextFillColorPrimary; disabled TextFillColorDisabled
 *   Placeholder  TextFillColorSecondary; disabled TextFillColorDisabled
 *   Header       SystemControlForegroundBaseHighBrush (#000 / #FFF, not TextFillColorPrimary),
 *                disabled SystemControlDisabledBaseMediumLowBrush (#66000000 / #66FFFFFF);
 *                TextBoxTopHeaderMargin 0,0,0,8.
 *   Description  SystemControlDescriptionTextForegroundBrush (#99000000 / #99FFFFFF).
 *
 * The header and description colors are pre-Fluent "SystemControl" brushes with no
 * Fluent token, so they are written here as light-dark() pairs.
 *
 * DeleteButton (U+E894 Cancel, 12px): a 30px column at the right of the box, shown while
 * focused and non-empty. Its ButtonLayoutGrid has Margin 0,4,4,4 and a transparent 1px
 * border, so its fill is 24x22 ending 4px inside the box's right border. Brushes:
 * SubtleFillColor{Transparent|Secondary|Tertiary}, glyph TextFillColor{Secondary|
 * Secondary|Tertiary}. PasswordBox's reveal button is the same button (.inner-button).
 *
 * Where the box has no width of its own, WinUI's grows by that column as it shows, and what is
 * beside it moves away, and back when the focus leaves: a press there can land on nothing. Ours
 * keeps its width, and the text makes room.
 */
export const textBoxStyles = css`
  :host {
    display: inline-flex;
    flex-direction: column;
    vertical-align: middle;
    min-width: var(--win-text-control-min-width);
    cursor: text;
    -webkit-user-select: auto;
    user-select: auto;

    --_bg: ${brush('text-control-background', 'control-fill-color-default')};
    --_fg: ${brush('text-control-foreground', 'text-fill-color-primary')};
    --_border: ${brush('text-control-border-brush', 'text-control-elevation-border-color')};
    --_border-bottom: ${brush('text-control-border-brush', 'text-control-elevation-border-color-bottom')};
    --_placeholder: ${brush('text-control-placeholder-foreground', 'text-fill-color-secondary')};
    --_header: var(--win-text-control-header-foreground, light-dark(#000000, #ffffff));
  }

  /* TextBoxTopHeaderMargin 0,0,0,8 under WinUI's 19px line: 20px + 7px here, so the box
     sits 27px below the header's top in both. */
  .header {
    margin: 0 0 calc(var(--win-space-8) - 1px);
    color: var(--_header);
    overflow-wrap: anywhere;
    cursor: default;
  }
  .header[hidden],
  .description[hidden] {
    display: none;
  }

  .base {
    position: relative;
    display: flex;
    align-items: stretch;
    min-height: var(--win-control-min-height);
    border: var(--win-stroke-width-default) solid var(--_border);
    border-bottom-color: var(--_border-bottom);
    border-radius: ${strokedRadius('control')};
    background: var(--_bg) padding-box;
    color: var(--_fg);
  }

  .input {
    flex: 1 1 auto;
    min-width: 0;
    width: 100%;
    margin: 0;
    padding: var(--win-text-control-padding);
    border: 0;
    border-radius: inherit;
    outline: none;
    background: transparent;
    color: inherit;
    font: inherit;
    /* WinUI's TextBox draws typed text with its own text engine: Segoe UI Variable's
       Small optical size ("Ada Lovelace": 84 DIP in the Gallery, 81 in Text, 84.5 in
       Small), half a DIP above a TextBlock on the same line (Gallery 2x ink centroid:
       0.98 device px). Its placeholder is a TextBlock, drawn by .placeholder below. */
    position: relative;
    top: -0.5px;
    font-family: var(--win-font-family-small);
    caret-color: currentColor;
    text-overflow: ellipsis;
  }
  /* The native placeholder stays for accessibility; .placeholder draws it. */
  .input::placeholder {
    color: transparent;
    opacity: 0;
  }
  /* WinUI's PlaceholderTextContentPresenter: a TextBlock under the text, same padding. */
  .placeholder {
    position: absolute;
    inset: 0;
    padding: var(--win-text-control-padding);
    overflow: hidden;
    color: var(--_placeholder);
    white-space: nowrap;
    text-overflow: ellipsis;
    pointer-events: none;
  }
  .placeholder[hidden] {
    display: none;
  }
  .input::selection {
    background-color: ${brush('text-control-selection-highlight-color', 'accent-fill-color-selected-text-background')};
    color: var(--win-text-on-accent-fill-color-selected-text);
  }
  /* The browser's own clear/reveal/spin affordances would double WinUI's. */
  .input::-ms-reveal,
  .input::-ms-clear,
  .input::-webkit-search-cancel-button,
  .input::-webkit-inner-spin-button,
  .input::-webkit-outer-spin-button {
    display: none;
    -webkit-appearance: none;
  }
  .input[type='number'] {
    -moz-appearance: textfield;
    appearance: textfield;
  }

  .inner-button {
    position: relative;
    flex: none;
    /* This wide, and yet nothing to the natural width of the box: a percentage counts there as the
       content's width, and the content is absolute. So the box does not grow on focus. */
    width: 100%;
    max-width: 29px;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: ${brush('text-control-button-foreground', 'text-fill-color-secondary')};
    font: inherit;
    cursor: default;
  }
  .inner-button[hidden],
  :host(:not(:focus-within)) .inner-button:not(.always) {
    display: none;
  }
  .inner-button-visual {
    position: absolute;
    inset: var(--win-space-4) var(--win-space-4) var(--win-space-4) 1px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: calc(var(--win-corner-radius-control) - var(--win-stroke-width-default) / 2);
    background-color: ${brush('text-control-button-background', 'subtle-fill-color-transparent')};
    font-family: var(--win-font-family-icons);
    font-size: 12px;
    line-height: 1;
  }
  .inner-button:hover .inner-button-visual {
    background-color: ${brush('text-control-button-background-pointer-over', 'subtle-fill-color-secondary')};
    color: ${brush('text-control-button-foreground-pointer-over', 'text-fill-color-secondary')};
  }
  .inner-button:active .inner-button-visual,
  .inner-button.pressed .inner-button-visual {
    background-color: ${brush('text-control-button-background-pressed', 'subtle-fill-color-tertiary')};
    color: ${brush('text-control-button-foreground-pressed', 'text-fill-color-tertiary')};
  }

  .description {
    color: light-dark(#00000099, #ffffff99);
    overflow-wrap: anywhere;
    cursor: default;
  }

  /* --- States ---------------------------------------------------------------- */

  :host(:hover) .base {
    --_bg: ${brush('text-control-background-pointer-over', 'control-fill-color-secondary')};
    --_fg: ${brush('text-control-foreground-pointer-over', 'text-fill-color-primary')};
    --_border: ${brush('text-control-border-brush-pointer-over', 'text-control-elevation-border-color')};
    --_border-bottom: ${brush('text-control-border-brush-pointer-over', 'text-control-elevation-border-color-bottom')};
    --_placeholder: ${brush('text-control-placeholder-foreground-pointer-over', 'text-fill-color-secondary')};
  }
  /* Focused: input-active fill and a 2px accent bottom edge drawn inside the box, so
     neither the box nor the text moves (WinUI takes the extra 1px from the content).
     The edge is a flat strip cut off by the box's outline, with the side borders curving
     down to it: a thicker border or an inset shadow would run up the corners. */
  :host(:focus-within) .base {
    --_bg: ${brush('text-control-background-focused', 'control-fill-color-input-active')};
    --_fg: ${brush('text-control-foreground-focused', 'text-fill-color-primary')};
    --_border: ${brush('text-control-border-brush-focused', 'text-control-elevation-border-color')};
    --_border-bottom: ${brush('text-control-border-brush-focused', 'text-control-elevation-border-color-focused-bottom')};
    --_placeholder: ${brush('text-control-placeholder-foreground-focused', 'text-fill-color-secondary')};
    border-bottom-color: transparent;
    background:
      linear-gradient(var(--_border-bottom), var(--_border-bottom)) 0 100% / 100%
        calc(2 * var(--win-stroke-width-default)) no-repeat border-box,
      var(--_bg) padding-box;
  }
  :host(:disabled) {
    cursor: default;
    --_header: var(--win-text-control-header-foreground-disabled, light-dark(#00000066, #ffffff66));
  }
  :host(:disabled) .base {
    --_bg: ${brush('text-control-background-disabled', 'control-fill-color-disabled')};
    --_fg: ${brush('text-control-foreground-disabled', 'text-fill-color-disabled')};
    --_border: ${brush('text-control-border-brush-disabled', 'control-stroke-color-default')};
    --_border-bottom: ${brush('text-control-border-brush-disabled', 'control-stroke-color-default')};
    --_placeholder: ${brush('text-control-placeholder-foreground-disabled', 'text-fill-color-disabled')};
  }

  /* High contrast: WinUI's HighContrast TextBox brushes. */
  @media (forced-colors: active) {
    .base {
      forced-color-adjust: none;
      --_bg: ButtonFace;
      --_fg: ButtonText;
      --_border: ButtonText;
      --_border-bottom: ButtonText;
      --_placeholder: CanvasText;
    }
    :host(:hover) .base {
      --_border: Highlight;
      --_border-bottom: Highlight;
    }
    :host(:focus-within) .base {
      --_border: Highlight;
      --_border-bottom: Highlight;
      border-bottom-color: Highlight;
      background: var(--_bg) padding-box;
      box-shadow: inset 0 0 0 1px Highlight;
    }
    :host(:disabled) .base {
      --_fg: GrayText;
      --_border: GrayText;
      --_border-bottom: GrayText;
      --_placeholder: GrayText;
    }
    .input::selection {
      background-color: Highlight;
      color: HighlightText;
    }
    .inner-button-visual {
      forced-color-adjust: none;
      color: ButtonText;
    }
    .inner-button:hover .inner-button-visual {
      color: Highlight;
    }
    .inner-button:active .inner-button-visual,
    .inner-button.pressed .inner-button-visual {
      background-color: Highlight;
      color: HighlightText;
    }
  }
`;
