import { css } from 'lit';
import { brush } from '../base/brushes.js';

/**
 * The Windows Community Toolkit's SizerBase (SizerBase.xaml): at least 8 by 8, with a padding of 4 around
 * a thumb of 4 by 24 with round ends, or 24 by 4 when it moves up and down. That makes it 12 thick.
 *
 *               background                       thumb
 *   rest        ControlAltFillColorTransparent   ControlStrongFillColorDefault
 *   hover       ControlAltFillColorTertiary
 *   dragging    ControlAltFillColorQuarternary
 *   disabled    ControlAltFillColorDisabled      opacity 0.45
 *
 * A press alone does not show. The background fades in 83 ms, and the focus ring is inside the edges.
 */
export const sizerStyles = css`
  :host {
    --_bg: ${brush('sizer-base-background', 'control-alt-fill-color-transparent')};
    position: relative;
    display: flex;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;
    min-width: 8px;
    min-height: 8px;
    padding: 4px;
    background: var(--_bg);
    cursor: ew-resize;
    outline: none;
    -webkit-user-select: none;
    user-select: none;
    touch-action: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color var(--win-duration-faster) linear;
  }
  :host([hidden]) {
    display: none;
  }
  :host(:state(horizontal)) {
    cursor: ns-resize;
  }
  :host(:hover) {
    --_bg: ${brush('sizer-base-background-pointer-over', 'control-alt-fill-color-tertiary')};
  }
  :host(:state(dragging)) {
    --_bg: ${brush('sizer-base-background-pressed', 'control-alt-fill-color-quarternary')};
  }
  :host([disabled]) {
    --_bg: ${brush('sizer-base-background-disabled', 'control-alt-fill-color-disabled')};
    cursor: default;
  }
  .thumb {
    flex: none;
    width: 4px;
    height: 24px;
    border-radius: 2px;
    background: ${brush('sizer-base-foreground', 'control-strong-fill-color-default')};
  }
  :host(:state(horizontal)) .thumb {
    width: 24px;
    height: 4px;
  }
  :host([no-thumb]) .thumb {
    display: none;
  }
  :host([disabled]) .thumb {
    opacity: 0.45;
  }
  .focus-ring {
    inset: 3px;
    border-radius: 0;
  }

  /* High contrast: the HighContrast dictionary's system colors. */
  @media (forced-colors: active) {
    :host {
      forced-color-adjust: none;
      --_bg: transparent;
    }
    :host(:hover) {
      --_bg: HighlightText;
    }
    :host(:state(dragging)) {
      --_bg: Highlight;
    }
    :host([disabled]) {
      --_bg: Canvas;
    }
    .thumb {
      background: ButtonText;
    }
  }
`;
