import { css } from 'lit';
import { brush } from '../base/brushes.js';
import { strokedRadius } from '../base/styles.js';

/**
 * WinUI AutoSuggestBoxTextBoxStyle and DefaultAutoSuggestBoxStyle (generic.xaml, WinAppSDK
 * WinUI 2.3.9), on top of the TextBox styles.
 *
 * Columns: the text, DeleteButton 32, QueryButton 32 with Margin 2,0,0,0, and 4
 * (AutoSuggestBoxRightButtonMargin). Both buttons' fills are 30 x 22 and 5 from the box's
 * edges: the delete button has Margin 0,4 and a transparent border around its fill, the query
 * button is 28 high with AutoSuggestBoxInnerButtonMargin 1,3. Their icons are 12px, and the
 * query button's is 1 off center (Padding 0,0,-2,0).
 *
 * The query button is there without focus too. Its icon is TextFillColorPrimary at rest and
 * TextFillColorSecondary once the box has focus or the pointer is over the button. Disabled,
 * it has Opacity 0 and keeps its place.
 *
 * SuggestionsContainer is as wide as the box and overlaps its edge by 1: AutoSuggestListMargin
 * 0,2, a 1px SurfaceStrokeColorFlyout border around acrylic, OverlayCornerRadius 8, and a list
 * of at most 374 (AutoSuggestListMaxHeight). AutoSuggestListPadding -1,0 lets the rows reach the
 * outside of the border. The border lies on what is under the list, not on the acrylic, so the
 * accent line of the box shows through it: hence the surface in ::before. While it is open the
 * corners where the two meet are square (AutoSuggestBoxHelper.KeepInteriorCornersSquare). It
 * opens without an animation.
 *
 * Over the box the suggestions are in reverse, so the first is next to the box.
 */
export const autoSuggestBoxStyles = css`
  .base {
    padding-inline-end: 4px;
  }
  .clear {
    max-width: 32px;
  }
  .clear-visual {
    inset: 4px 0 4px 2px;
  }
  .inner-button:dir(rtl) .clear-visual {
    inset: 4px 2px 4px 0;
  }

  /* Always there, so it counts in the natural width. */
  .query {
    width: 34px;
    max-width: none;
    color: var(--win-text-fill-color-primary);
  }
  .query-visual {
    inset-block: 4px;
    inset-inline: 4px 0;
    padding-inline-start: 2px;
  }
  .query-visual ::slotted(*) {
    display: block;
    max-width: 12px;
    max-height: 12px;
  }
  :host(:focus-within) .query {
    color: ${brush('text-control-button-foreground', 'text-fill-color-secondary')};
  }
  .query:disabled {
    opacity: 0;
  }
  .placeholder {
    inset-inline-end: 4px;
  }
  .base:has(.query:not([hidden])) .placeholder {
    inset-inline-end: 38px;
  }

  :host(:state(list-below)) .base {
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }
  :host(:state(list-above)) .base {
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }

  .popup {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: 2px 0;
    flex-direction: column;
    overflow: visible;
    border: var(--win-stroke-width-default) solid ${brush('auto-suggest-box-suggestions-list-border-brush', 'surface-stroke-color-flyout')};
    border-radius: 0 0 ${strokedRadius('overlay')} ${strokedRadius('overlay')};
    background: none;
    color: var(--win-text-fill-color-primary);
    font: var(--win-type-body);
    cursor: default;
    z-index: 2147483647;
  }
  .popup::before {
    --_radius: calc(var(--win-corner-radius-overlay) - var(--win-stroke-width-default) / 2);
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: 0 0 var(--_radius) var(--_radius);
    background: ${brush('auto-suggest-box-suggestions-list-background', 'acrylic-background-fill-color-default-fallback')};
    box-shadow: var(--win-elevation-flyout);
  }
  .popup.above {
    border-radius: ${strokedRadius('overlay')} ${strokedRadius('overlay')} 0 0;
  }
  .popup.above::before {
    border-radius: var(--_radius) var(--_radius) 0 0;
  }
  .popup:not(.open) {
    display: none;
  }
  .popup.open {
    display: flex;
  }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .popup::before {
      background-color: ${brush('auto-suggest-box-suggestions-list-background', 'acrylic-background-fill-color-default')};
      -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
      backdrop-filter: var(--win-acrylic-backdrop-filter);
    }
  }
  .list {
    display: flex;
    flex-direction: column;
    min-height: 0;
    max-height: 374px;
    margin-inline: -1px;
    overflow: hidden auto;
    overscroll-behavior: contain;
    outline: none;
  }
  .above .list {
    flex-direction: column-reverse;
  }

  /* High contrast: WinUI's HighContrast TextControlButton and AutoSuggestBox brushes. */
  @media (forced-colors: active) {
    .query-visual {
      color: ButtonText;
    }
    .popup {
      forced-color-adjust: none;
      background: ButtonFace;
      border-color: CanvasText;
      color: ButtonText;
    }
    .popup::before {
      content: none;
    }
  }
`;
