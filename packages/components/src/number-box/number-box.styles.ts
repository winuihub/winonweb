import { css } from 'lit';
import { brush } from '../base/brushes.js';
import { innerRadius, popupRing, strokedRadius } from '../base/styles.js';

/**
 * WinUI NumberBox (generic.xaml, WinAppSDK WinUI 2.3.9), on top of the TextBox styles.
 *
 * The box is NumberBoxTextBoxStyle: DefaultTextBoxStyle with a DeleteButton column of
 * MinWidth 40 (TextBox's is 30) and a SpinButtonsColumn. Gallery 2x (box 240 wide,
 * focused at 61): the delete glyph's centre is 94 DIP from the box's right edge, the
 * spin chevrons' 56 and 20, as the columns below put them.
 *
 * Inline (SpinButtonPlacementMode Inline): SpinButtonsColumn 72, holding the Up and Down
 * RepeatButtons (NumberBoxSpinButtonStyle): MinWidth 32, stretched to 24 by Margin 4 /
 * 0,4,4,4, BorderThickness 0,1,1,1 (transparent), CornerRadius 4, glyph U+E70E / U+E70D
 * at the NumberBox's FontSize 14 (the local value beats the style's 12) in the symbol
 * font. NumberBox remaps the RepeatButton brushes to TextControlButton*: transparent,
 * hover SubtleFillColorSecondary, pressed SubtleFillColorTertiary with a
 * TextFillColorTertiary glyph. Disabled (a bound reached, or no value) is not remapped:
 * ControlFillColorDisabled with a TextFillColorDisabled glyph.
 *
 * Compact: PopupIndicator U+EC8F, 12px, TextFillColorSecondary, margin 0,0,8,0. Focus
 * opens a Popup at HorizontalOffset -21 / VerticalOffset -27 from the box's right edge:
 * padding 6, 1px NumberBoxPopupBorderBrush (#0F000000 / #33000000), OverlayCornerRadius
 * 8, acrylic, two 36x36 RepeatButtons (font 16, the up one 4 above the down one).
 *
 * In CSS the box's 1px border is outside .base's content box, so a WinUI offset from
 * the box's outer edge is one less here.
 */
export const numberBoxStyles = css`
  /* NumberBoxMinWidth 120 is set by the SpinButtonsVisible state only; otherwise the
     TextBox minimum (64) holds (Gallery compact sample: 102 wide). */
  :host([spin-buttons='inline']) {
    min-width: 120px;
  }

  /* DeleteButton: MinWidth 40, ButtonLayoutGrid margin 0,4,4,4 plus a 1px transparent
     border. With no spin column it ends at the box's outer edge (39 inside the border,
     fill 5 from the edge, as TextBox); before a spin column it ends inside the box. */
  .clear {
    max-width: 39px;
  }
  :host([spin-buttons='inline']) .clear,
  :host([spin-buttons='compact']) .clear {
    max-width: 40px;
  }
  :host([spin-buttons='inline']) .clear-visual,
  :host([spin-buttons='compact']) .clear-visual {
    right: 5px;
  }

  .spin {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 32px;
    margin: 3px 4px 3px 0;
    padding: 0;
    border: solid transparent;
    border-width: 1px 1px 1px 0;
    border-radius: ${strokedRadius('control')};
    background: var(--_spin-bg, ${brush('text-control-button-background', 'subtle-fill-color-transparent')}) padding-box;
    color: var(--_spin-fg, ${brush('text-control-button-foreground', 'text-fill-color-secondary')});
    font-family: var(--win-font-family-icons);
    font-size: 14px;
    line-height: 1;
    cursor: default;
    -webkit-user-select: none;
    user-select: none;
    touch-action: none;
  }
  .spin.down {
    margin-right: 3px;
  }
  .spin:hover {
    --_spin-bg: ${brush('text-control-button-background-pointer-over', 'subtle-fill-color-secondary')};
    --_spin-fg: ${brush('text-control-button-foreground-pointer-over', 'text-fill-color-secondary')};
  }
  .spin:active,
  .spin.pressed {
    --_spin-bg: ${brush('text-control-button-background-pressed', 'subtle-fill-color-tertiary')};
    --_spin-fg: ${brush('text-control-button-foreground-pressed', 'text-fill-color-tertiary')};
  }
  .spin:disabled {
    --_spin-bg: var(--win-control-fill-color-disabled);
    --_spin-fg: var(--win-text-fill-color-disabled);
  }
  .spin[hidden],
  .indicator[hidden] {
    display: none;
  }

  .indicator {
    flex: none;
    align-self: center;
    width: 12px;
    margin-right: 7px;
    color: ${brush('number-box-popup-indicator-foreground', 'text-fill-color-secondary')};
    font-family: var(--win-font-family-icons);
    font-size: 12px;
    line-height: 1;
    text-align: center;
    pointer-events: none;
  }

  .popup {
    position: fixed;
    inset: auto;
    --_border: var(--win-stroke-width-default);
    margin: var(--_border);
    display: none;
    flex-direction: column;
    gap: 4px;
    padding: 6px;
    border: 0;
    border-radius: ${innerRadius('overlay')};
    background: ${brush('number-box-popup-background', 'acrylic-background-fill-color-default-fallback')};
    box-shadow: ${popupRing(brush('number-box-popup-border-brush', 'surface-stroke-color-flyout'))};
    color: var(--win-text-fill-color-primary);
    z-index: 2147483647;
  }
  .popup.open {
    display: flex;
  }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .popup {
      background-color: ${brush('number-box-popup-background', 'acrylic-background-fill-color-default')};
      -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
      backdrop-filter: var(--win-acrylic-backdrop-filter);
    }
  }
  .popup .spin {
    width: 36px;
    height: 36px;
    margin: 0;
    border: 0;
    border-radius: var(--win-corner-radius-control);
    font-size: 16px;
  }

  :host(:disabled) .spin {
    --_spin-bg: var(--win-control-fill-color-disabled);
    --_spin-fg: var(--win-text-fill-color-disabled);
  }

  @media (forced-colors: active) {
    .spin,
    .indicator,
    .popup {
      forced-color-adjust: none;
    }
    .spin {
      --_spin-bg: transparent;
      --_spin-fg: ButtonText;
    }
    .spin:hover {
      --_spin-fg: Highlight;
    }
    .spin:active,
    .spin.pressed {
      --_spin-bg: Highlight;
      --_spin-fg: HighlightText;
    }
    .spin:disabled,
    :host(:disabled) .spin {
      --_spin-bg: transparent;
      --_spin-fg: GrayText;
    }
    .indicator {
      color: ButtonText;
    }
    .popup {
      margin: 0;
      background: ButtonFace;
      border: var(--_border) solid CanvasText;
      border-radius: ${strokedRadius('overlay')};
      box-shadow: none;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
`;
