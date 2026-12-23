import { css, type CSSResult } from 'lit';
import { brush, states } from '../base/brushes.js';
import { innerRadius, popupRing, strokedRadius } from '../base/styles.js';

/**
 * WinUI DefaultMenuFlyoutItemStyle, DefaultToggleMenuFlyoutItemStyle,
 * DefaultRadioMenuFlyoutItemStyle and DefaultMenuFlyoutSubItemStyle (generic.xaml,
 * WinAppSDK WinUI 2.3.9). One row layout serves all four.
 *
 * The host is the control box: LayoutRoot's Margin 4,2,4,2 becomes the host's padding,
 * because the keyboard focus visual is drawn on the control box (Gallery: the ring spans
 * the menu's full interior width and the 40 DIP row including the margins). The ring is
 * drawn inward from that box, 2 outer + 1 inner, with a 4 DIP outer corner.
 *
 * LayoutRoot (`.base`): Padding 11,8,11,9 (touch / programmatic opening) or 11,4,11,5
 * (NarrowPadding: opened by mouse, pen or keyboard); CornerRadius 4; FontSize 14. The
 * TextBlock line is 19 DIP in WinUI and 20 in CSS, so the bottom padding gives up 1px:
 * 36 and 28 DIP rows (Gallery: 36 at default padding).
 *
 * Columns: check (28 when the menu has any toggle or radio item: a 12 DIP glyph and a
 * 16 DIP gap), icon (28 when the menu has any icon: 16 DIP icon, 12 gap), text (*), and
 * a trailing accelerator (Caption, margin 24 from the text) or sub-menu chevron (12 DIP,
 * margin 24,0,0,-1). Gallery: check ink 12.5-21.5 from LayoutRoot, text ink from 39.5-40
 * with a check column, chevron ink centred in the cell ending 11 from the right.
 *
 *   rest      SubtleFillColorTransparent   TextFillColorPrimary
 *   hover     SubtleFillColorSecondary     TextFillColorPrimary
 *   pressed   SubtleFillColorTertiary      TextFillColorPrimary (chevron: Tertiary)
 *   sub-menu  SubtleFillColorSecondary     (MenuFlyoutSubItem SubMenuOpened)
 *   disabled  transparent                  TextFillColorDisabled
 *
 * Check glyph, accelerator and chevron are TextFillColorSecondary at rest; the check glyph
 * turns primary on hover and press.
 */
const menuItemBox = css`
  :host {
    display: block;
    position: relative;
    padding: 2px 4px;
    outline: none;
    flex: none;
  }

  /* The "..." menu of a breadcrumb bar has other margins. */
  .focus-ring {
    inset: var(--_win-menu-ring-inset, 3px);
    border-radius: 2px;
  }

  .base {
    display: grid;
    grid-template-columns: var(--_check-col, 0px) var(--_icon-col, 0px) minmax(0, 1fr) auto;
    align-items: center;
    padding: 8px 11px 8px;
    border-radius: var(--win-corner-radius-control);
    background-color: var(--_bg);
    color: var(--_fg);
    white-space: nowrap;
  }
  :host(:state(narrow)) .base {
    padding: 4px 11px 4px;
  }
  :host(:state(has-check)) .base {
    --_check-col: 28px;
  }
  :host(:state(has-icon)) .base {
    --_icon-col: 28px;
  }

  .check {
    grid-column: 1;
    grid-row: 1;
    display: none;
    width: 12px;
    font: 12px/12px var(--win-font-family-icons);
    color: var(--_check-fg);
    opacity: 0;
  }
  :host(:state(has-check)) .check {
    display: block;
  }
  :host(:state(checked)) .check {
    opacity: 1;
  }

  .icon {
    grid-column: 2;
    grid-row: 1;
    display: none;
    width: 16px;
    height: 16px;
    font: 16px/16px var(--win-font-family-icons);
    color: var(--_fg);
    overflow: hidden;
  }
  :host(:state(has-icon)) .icon {
    display: block;
  }
  .icon ::slotted(*) {
    display: block;
    width: 16px;
    height: 16px;
  }

  .label {
    grid-column: 3;
    grid-row: 1;
    display: block;
    overflow: hidden;
    text-overflow: clip;
  }
  /*
   * WinUI centres the check, icon and chevron in a 19 DIP content box (padding 8,9 or
   * 4,5 around a 19 DIP line); ours is a 20px line with 8,8 or 4,4, which centres them
   * half a DIP lower. Gallery 2x: check ink from 61.5, chevron from 58 and 98; 0.5 more
   * here without this.
   */
  .check,
  .icon,
  .chevron {
    position: relative;
    top: -0.5px;
  }

  .accelerator {
    grid-column: 4;
    grid-row: 1;
    min-width: var(--_win-menu-accelerator-width, 0px);
    margin-inline-start: 24px;
    font: var(--win-type-caption);
    color: var(--_accel-fg);
    text-align: end;
  }
  /* MenuFlyoutItem's accelerator has Margin 24,4,0,0; the toggle and radio items' 24,0,0,0. */
  :host(:state(plain)) .accelerator {
    margin-top: 4px;
  }
  .accelerator:empty {
    display: none;
  }

  .chevron {
    grid-column: 4;
    grid-row: 1;
    width: 12px;
    margin-inline-start: 24px;
    margin-bottom: -1px;
    font: 12px/12px var(--win-font-family-icons);
    color: var(--_glyph);
  }
  .chevron:dir(rtl) {
    transform: scaleX(-1);
  }

`;

const ITEM_STATES = ['.base', ':host(:hover:not([disabled])) .base', ':host(:state(pressed):not([disabled])) .base', ':host([disabled]) .base'];
const fill = [
  'subtle-fill-color-transparent',
  'subtle-fill-color-secondary',
  'subtle-fill-color-tertiary',
  'subtle-fill-color-transparent',
] as const;
const text = ['text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-disabled'] as const;
const accelerator = [
  'text-fill-color-secondary',
  'text-fill-color-secondary',
  'text-fill-color-secondary',
  'text-fill-color-disabled',
] as const;

/**
 * WinUI's toggle and radio items use some of the sub-item's names (for a pressed or disabled one).
 * Here all that is not a sub-item has the item's, and the check mark follows the text except at rest.
 */
const itemStates = css`
  ${states(ITEM_STATES, {
    '--_bg': ['menu-flyout-item-background', ...fill],
    '--_fg': ['menu-flyout-item-foreground', ...text],
    '--_accel-fg': ['menu-flyout-item-keyboard-accelerator-text-foreground', ...accelerator],
    '--_check-fg': ['menu-flyout-item-foreground', '', 'text-fill-color-primary', 'text-fill-color-primary', 'text-fill-color-disabled'],
  })}
  .base {
    --_check-fg: ${brush('menu-flyout-sub-item-chevron', 'text-fill-color-secondary')};
  }
`;
const subItemStates = css`
  ${states(ITEM_STATES, {
    '--_bg': ['menu-flyout-sub-item-background', ...fill],
    '--_fg': ['menu-flyout-sub-item-foreground', ...text],
    '--_glyph': [
      'menu-flyout-sub-item-chevron',
      'text-fill-color-secondary',
      'text-fill-color-secondary',
      'text-fill-color-tertiary',
      'text-fill-color-disabled',
    ],
  })}
  :host(:state(submenu-open):not([disabled]):not(:state(pressed))) .base {
    --_bg: ${brush('menu-flyout-sub-item-background-sub-menu-opened', 'subtle-fill-color-secondary')};
    --_fg: ${brush('menu-flyout-sub-item-foreground-sub-menu-opened', 'text-fill-color-primary')};
    --_glyph: ${brush('menu-flyout-sub-item-chevron-sub-menu-opened', 'text-fill-color-secondary')};
  }
`;

const menuItemForcedColors: CSSResult = css`
  /* High contrast: WinUI's HighContrast MenuFlyoutItem brushes. */
  @media (forced-colors: active) {
    .base {
      forced-color-adjust: none;
      --_bg: transparent;
      --_fg: ButtonText;
      --_glyph: ButtonText;
      --_check-fg: ButtonText;
      --_accel-fg: CanvasText;
    }
    :host(:hover:not([disabled])) .base,
    :host(:state(submenu-open):hover:not([disabled]):not(:state(pressed))) .base,
    :host(:state(pressed):not([disabled])) .base {
      --_bg: Highlight;
      --_fg: HighlightText;
      --_glyph: HighlightText;
      --_check-fg: HighlightText;
      --_accel-fg: HighlightText;
    }
    :host(:state(submenu-open):not([disabled]):not(:state(pressed)):not(:hover)) .base {
      --_bg: transparent;
      --_fg: Highlight;
      --_glyph: Highlight;
    }
    :host([disabled]) .base {
      --_bg: transparent;
      --_fg: GrayText;
      --_glyph: GrayText;
      --_check-fg: GrayText;
      --_accel-fg: GrayText;
    }
  }
`;

export const menuFlyoutItemStyles = [menuItemBox, itemStates, menuItemForcedColors];
export const menuFlyoutSubItemStyles = [menuItemBox, subItemStates, menuItemForcedColors];

/**
 * WinUI DefaultMenuFlyoutPresenterStyle: the menu surface, shared by the root menu and
 * every sub-menu.
 *
 * Border 1 (HC 2) SurfaceStrokeColorFlyout, CornerRadius 8 (OverlayCornerRadius), Padding
 * 0,2,0,2, MinWidth 96 (FlyoutThemeMinWidth), MaxWidth 456 (FlyoutThemeMaxWidth), MinHeight
 * 32, acrylic background (DesktopAcrylicBackdrop; the fallback colour is what the Gallery
 * capture shows: #F9F9F9 light, #2C2C2C dark), flyout elevation shadow. Vertical scrolling
 * when taller than the window.
 */
export const menuPopupStyles = css`
  .popup {
    position: fixed;
    inset: auto;
    --_border: var(--win-stroke-width-default);
    margin: var(--_border);
    padding: 2px 0;
    /* The 96 DIP minimum is the content's, inside the border (the ScrollViewer's
       FlyoutContentMinWidth): the Gallery's DropDownButton menu is 98 wide, items 88. */
    min-width: 96px;
    max-width: calc(min(456px, 100vw) - 2 * var(--_border));
    min-height: calc(32px - 2 * var(--_border));
    max-height: calc(100vh - 2 * var(--_border));
    overflow: hidden auto;
    overscroll-behavior: contain;
    border: 0;
    border-radius: ${innerRadius('overlay')};
    background: ${brush('menu-flyout-presenter-background', 'acrylic-background-fill-color-default-fallback')};
    box-shadow: ${popupRing(brush('menu-flyout-presenter-border-brush', 'surface-stroke-color-flyout'))};
    color: var(--win-text-fill-color-primary);
    font: var(--win-type-body);
    text-align: start;
    outline: none;
    z-index: 2147483647;
  }
  .popup:not(.open) {
    display: none;
  }
  /* A flex column: the items' 2px paddings stack without collapsing. */
  .popup.open {
    display: flex;
    flex-direction: column;
    animation: win-menu-open var(--win-duration-normal) var(--win-easing-fast-out-slow-in);
  }
  .popup.open.up {
    animation-name: win-menu-open-up;
  }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .popup {
      background-color: ${brush('menu-flyout-presenter-background', 'acrylic-background-fill-color-default')};
      -webkit-backdrop-filter: var(--win-acrylic-backdrop-filter);
      backdrop-filter: var(--win-acrylic-backdrop-filter);
    }
  }
  /* Unfold away from the anchor: downwards, or upwards for a menu above its anchor. */
  @keyframes win-menu-open {
    from {
      clip-path: inset(-1px -1px 100% -1px round ${strokedRadius('overlay')});
    }
    to {
      clip-path: inset(-1px -1px -1px -1px round ${strokedRadius('overlay')});
    }
  }
  @keyframes win-menu-open-up {
    from {
      clip-path: inset(100% -1px -1px -1px round ${strokedRadius('overlay')});
    }
    to {
      clip-path: inset(-1px -1px -1px -1px round ${strokedRadius('overlay')});
    }
  }

  @media (forced-colors: active) {
    .popup {
      forced-color-adjust: none;
      margin: 0;
      min-width: 100px;
      max-width: min(456px, 100vw);
      min-height: 32px;
      max-height: 100vh;
      border: 2px solid CanvasText;
      border-radius: ${strokedRadius('overlay')};
      background: Canvas;
      box-shadow: none;
      color: CanvasText;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
`;
