import { css } from 'lit';
import { brush } from '../base/brushes.js';

/**
 * WinUI InfoBadge (generic.xaml, WinAppSDK WinUI 2.3.9, and InfoBadge.cpp):
 *
 *   Dot    4 by 4
 *   Value  text of 11 with margin 4,0,4,2, at least as wide as tall: 16 tall (MaxHeight), and
 *          16, 18.5, 24.5, ... wide
 *   Icon   16 by 16 with an icon of 8 (margin 4)
 *
 * The corner radius is half the height. Foreground TextOnAccentFillColorPrimary. Background
 * AccentFillColorDefault, and per severity SystemFillColor{Attention | SolidNeutral | Success |
 * Caution | Critical}.
 *
 * A FontIconSource has another margin (4,0,4,2), which makes it 14 in a badge of 22 by 16 and
 * lets most glyphs touch the edge. WinUI's own icon styles set that back with a Padding, so here
 * every icon is 8.
 */
export const infoBadgeStyles = css`
  :host {
    display: inline-block;
    vertical-align: middle;
    flex: none;
  }

  .badge {
    --_bg: ${brush('info-badge-background', 'accent-fill-color-default')};
    --_fg: ${brush('info-badge-foreground', 'text-on-accent-fill-color-primary')};
    display: flex;
    justify-content: center;
    width: max-content;
    min-width: 4px;
    height: 4px;
    border-radius: 2px;
    background: var(--_bg);
    color: var(--_fg);
  }
  .value,
  .icon {
    min-width: 16px;
    height: 16px;
    border-radius: 8px;
  }

  /* WinUI centers it in 14: half a pixel up, and down again by DirectWrite's baseline. */
  .text {
    flex: none;
    margin-inline: 4px;
    font: var(--win-font-weight-regular) 11px/1.330078 var(--win-font-family-caption);
    /* DirectWrite's optical size for 11: its size in points. */
    font-variation-settings: 'opsz' 8.25;
    white-space: nowrap;
  }

  .glyph {
    display: block;
    width: 8px;
    height: 8px;
    margin: 4px;
    overflow: hidden;
    font: 8px/8px var(--win-font-family-icons);
  }
  .glyph[hidden] {
    display: none;
  }
  .glyph ::slotted(*) {
    display: block;
    width: 8px;
    height: 8px;
  }

  :host([severity='attention']) .badge {
    --_bg: var(--win-system-fill-color-attention);
  }
  :host([severity='informational']) .badge {
    --_bg: var(--win-system-fill-color-solid-neutral);
  }
  :host([severity='success']) .badge {
    --_bg: var(--win-system-fill-color-success);
  }
  :host([severity='caution']) .badge {
    --_bg: var(--win-system-fill-color-caution);
  }
  :host([severity='critical']) .badge {
    --_bg: var(--win-system-fill-color-critical);
  }

  /* WinUI's HighContrast dictionary. Its HighlightText on a severity's WindowText is not a pair
     that has to contrast, so Canvas there. */
  @media (forced-colors: active) {
    .badge {
      forced-color-adjust: none;
      --_bg: Highlight;
      --_fg: HighlightText;
    }
    :host([severity]) .badge {
      --_bg: CanvasText;
      --_fg: Canvas;
    }
  }
`;
