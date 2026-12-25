import { css } from 'lit';
import { brush } from '../base/brushes.js';

/**
 * WinUI DefaultMenuBarStyle (generic.xaml, WinAppSDK WinUI 2.3.9): the items in a row from the
 * start, MenuBarHeight 40 at least, and as wide as there is room.
 */
export const menuBarStyles = css`
  :host {
    display: flex;
    min-height: 40px;
    background-color: ${brush('menu-bar-background', 'subtle-fill-color-transparent')};
  }
  :host([hidden]) {
    display: none;
  }
`;

/**
 * WinUI's MenuBarItem style: MenuBarItemMargin 4 around a button with MenuBarItemButtonPadding
 * 10,4, which is as tall as the bar leaves it: 32 in one of 40. In a stack of its own a Button is
 * no less than 32 tall either.
 *
 *   rest          SubtleFillColorTransparent
 *   pointer over  SubtleFillColorSecondary    also while its menu is open
 *   pressed       SubtleFillColorTertiary
 *   selected      SubtleFillColorTertiary     its menu is open
 *
 * The text is TextFillColorPrimary in all of them. MenuBarItemBorderBrush has a thickness of 0
 * except in high contrast, where it is 2.
 */
export const menuBarItemStyles = css`
  :host {
    display: block;
    position: relative;
    flex: none;
    margin: 4px;
  }
  .base {
    display: flex;
    align-items: center;
    height: 100%;
    min-height: 32px;
    padding: 4px 10px;
    border-radius: var(--win-corner-radius-control);
    background-color: var(--_bg);
    color: var(--_fg);
    white-space: nowrap;

    --_bg: ${brush('menu-bar-item-background', 'subtle-fill-color-transparent')};
    --_fg: ${brush('menu-bar-item-foreground', 'text-fill-color-primary')};
  }
  /* The half pixel is DirectWrite's baseline (see info-bar.styles.ts). */
  .label {
    display: block;
    position: relative;
    top: 0.5px;
    line-height: var(--win-text-block-line-height, 1.330078);
  }

  /* FocusVisualMargin -3. */
  .focus-ring {
    inset: 0;
  }

  :host(:state(open)) .base {
    --_bg: ${brush('menu-bar-item-background-selected', 'subtle-fill-color-tertiary')};
  }
  /* On the button and not the host: the open menu is a part of the host too. */
  .enabled:hover.enabled {
    --_bg: ${brush('menu-bar-item-background-pointer-over', 'subtle-fill-color-secondary')};
  }
  .enabled:active.enabled {
    --_bg: ${brush('menu-bar-item-background-pressed', 'subtle-fill-color-tertiary')};
  }
  .disabled {
    --_fg: var(--win-text-fill-color-disabled);
  }

  /* WinUI's HighContrast dictionary. */
  @media (forced-colors: active) {
    .base,
    :host(:state(open)) .base,
    .enabled:hover.enabled,
    .enabled:active.enabled {
      forced-color-adjust: none;
      --_bg: transparent;
      --_fg: ButtonText;
      --_border: ButtonText;
    }
    :host(:state(open)) .base,
    .enabled:hover.enabled,
    .enabled:active.enabled {
      --_bg: ButtonFace;
      --_border: Highlight;
    }
    .base.disabled {
      --_fg: GrayText;
      --_border: GrayText;
    }
    .base::after {
      content: '';
      position: absolute;
      inset: 0;
      border: 2px solid var(--_border);
      border-radius: inherit;
      pointer-events: none;
    }
  }
`;
