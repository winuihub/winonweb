import { css } from 'lit';
import { brush } from '../base/brushes.js';

/**
 * WinUI DefaultSelectorBarStyle (generic.xaml, WinAppSDK WinUI 2.3.9): the items in a row,
 * left-aligned, with SelectorBarPadding 0,4 and no fill of its own.
 *
 * In WinUI only a MaxWidth makes the row scroll; in a container that is too narrow it is cut
 * off. Here it scrolls in both.
 */
export const selectorBarStyles = css`
  :host {
    display: block;
    width: fit-content;
    min-width: 0;
    max-width: 100%;
  }
  .items {
    display: flex;
    align-items: center;
    width: max-content;
    padding-block: var(--win-space-4);
  }
`;

/**
 * WinUI DefaultSelectorBarItemStyle.
 *
 * Layout: SelectorBarItemPadding 12,10,12,7 around the icon and the text, 8 apart, and under
 * them a row for the pill. The icon is 20 DIP drawn at SelectorBarItemIconScale 0.8, with a
 * margin of -2 on both sides: a 16px glyph in a box 16 wide and 20 tall.
 *
 * Foreground (rest | pointer over | pressed | disabled), icon and text alike:
 *   unselected  TextFillColor{Primary|Secondary|Tertiary|Disabled}
 *   selected    TextFillColor{Primary|Secondary|Secondary|Primary}
 * SelectedNormal goes on top of Disabled, so a selected item keeps its full color when it is
 * disabled and only its pill turns gray.
 *
 * The pill is 4 by 3 and SelectedNormal scales it to 16 by 3 while it fades in, over
 * ComboBoxItemScaleAnimationDuration (167ms) with KeySpline 0,0,0,1. RadiusX 0.5 is scaled
 * with it. Nothing animates when the selection goes.
 */
export const selectorBarItemStyles = css`
  :host {
    --_fg: ${brush('selector-bar-item-foreground', 'text-fill-color-primary')};
    --_pill: ${brush('selector-bar-item-pill-fill', 'accent-fill-color-default')};
    display: block;
    position: relative;
    flex: none;
    border-radius: var(--win-corner-radius-control);
    /* Room for the focus ring when it is scrolled into view. */
    scroll-margin-inline: 2px;
  }

  /* The pill is centered on the contents and not on the item, which can be wider. */
  .layout {
    display: grid;
    justify-items: center;
    width: max-content;
    color: var(--_fg);
  }
  .content {
    display: flex;
    align-items: flex-start;
    gap: var(--win-space-8);
    padding: 10px 12px 7px;
  }

  .pill {
    width: 16px;
    height: 3px;
    border-radius: 2px / 1px;
    background: var(--_pill);
    opacity: 0;
    transform: scaleX(0.25);
    pointer-events: none;
  }
  :host([selected]) .pill {
    opacity: 1;
    transform: none;
    transition:
      opacity var(--win-duration-fast) cubic-bezier(0, 0, 0, 1),
      transform var(--win-duration-fast) cubic-bezier(0, 0, 0, 1);
  }

  /* FocusVisualMargin -2; the ring adds 3px itself. WinUI keeps it inside the scroller, so
     beside the first and the last item it does not stick out. */
  .focus-ring {
    inset: 1px;
    border-radius: var(--win-corner-radius-control);
  }
  :host(:first-of-type) .focus-ring {
    inset-inline-start: 3px;
  }
  :host(:last-of-type) .focus-ring {
    inset-inline-end: 3px;
  }

  :host([selected]) .layout {
    --_fg: ${brush('selector-bar-item-foreground-selected', 'text-fill-color-primary')};
  }
  :host(:hover) .enabled.enabled,
  :host(:active) .enabled.enabled {
    --_fg: ${brush('selector-bar-item-foreground-pointer-over', 'text-fill-color-secondary')};
  }
  :host(:not([selected]):active) .enabled.enabled {
    --_fg: ${brush('selector-bar-item-foreground-pressed', 'text-fill-color-tertiary')};
  }
  .disabled {
    --_pill: ${brush('selector-bar-item-disabled-pill-fill', 'accent-fill-color-disabled')};
  }
  :host(:not([selected])) .disabled {
    --_fg: ${brush('selector-bar-item-foreground-disabled', 'text-fill-color-disabled')};
  }

  /* WinUI's HighContrast dictionary. It gives a disabled item's pill the color of the window,
     which hides it: GrayText instead. */
  @media (forced-colors: active) {
    .layout,
    :host([selected]) .layout {
      forced-color-adjust: none;
      --_fg: ButtonText;
      --_pill: Highlight;
    }
    :host(:hover) .enabled.enabled,
    :host(:active) .enabled.enabled,
    :host(:not([selected]):active) .enabled.enabled,
    :host(:not([selected])) .disabled {
      --_fg: GrayText;
    }
    .layout.disabled,
    :host([selected]) .layout.disabled {
      --_pill: GrayText;
    }
  }
`;
