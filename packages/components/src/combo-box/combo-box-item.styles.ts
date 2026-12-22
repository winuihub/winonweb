import { css } from 'lit';

/**
 * WinUI DefaultComboBoxItemStyle (generic.xaml, WinAppSDK WinUI 2.3.9).
 *
 * LayoutRoot Margin 5,2,5,2, BorderThickness 1, Padding 11,5,11,7, CornerRadius 3. The
 * border takes the background's brush in every state but SelectedUnfocused, so with
 * InnerBorderEdge sizing the two read as one fill. 1 + 5 + 19 + 7 + 1 = 33 DIP, a 37
 * DIP pitch (Gallery: 33 and 37); CSS's 20px line takes the 1px from the bottom padding.
 *
 * Selected: a 3 x 16 accent pill (ComboBoxItemPill, radius 1.5) at the inner left edge,
 * centred; SelectedPressed scales it to 0.625 over 167ms, spline 0,0,0,1.
 *
 *   rest       SubtleFillColorTransparent      TextFillColorPrimary
 *   hover      SubtleFillColorSecondary        TextFillColorPrimary
 *   pressed    SubtleFillColorTertiary         TextFillColorSecondary
 *   selected   SubtleFillColorSecondary        (hover: Tertiary; pressed: Secondary + text secondary)
 *   disabled   SubtleFillColorDisabled         TextFillColorDisabled
 *
 * UseSystemFocusVisuals with FocusVisualMargin -3: the standard ring hugs the item.
 */
export const comboBoxItemStyles = css`
  :host {
    display: block;
    position: relative;
    margin: 2px 5px;
    padding: 5px 11px 6px;
    border: var(--win-stroke-width-default) solid var(--_bg);
    border-radius: 3px;
    background: var(--_bg) padding-box;
    color: var(--_fg);
    white-space: nowrap;

    --_bg: var(--win-subtle-fill-color-transparent);
    --_fg: var(--win-text-fill-color-primary);
    --_pill-opacity: 0;
    --_pill-scale: 1;
  }

  .label {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .pill {
    position: absolute;
    top: 50%;
    inset-inline-start: 0;
    width: 3px;
    height: 16px;
    border-radius: 1.5px;
    background-color: var(--win-accent-fill-color-default);
    translate: 0 -50%;
    opacity: var(--_pill-opacity);
    scale: 1 var(--_pill-scale);
    transition: scale var(--win-duration-fast) var(--win-easing-fast-out-slow-in);
  }

  .focus-ring {
    inset: 0;
    border-radius: 4px;
  }

  :host(:hover:not([disabled])) {
    --_bg: var(--win-subtle-fill-color-secondary);
  }
  :host(:active:not([disabled])) {
    --_bg: var(--win-subtle-fill-color-tertiary);
    --_fg: var(--win-text-fill-color-secondary);
  }
  :host(:state(selected)) {
    --_bg: var(--win-subtle-fill-color-secondary);
    --_pill-opacity: 1;
  }
  :host(:state(selected):hover:not([disabled])) {
    --_bg: var(--win-subtle-fill-color-tertiary);
  }
  :host(:state(selected):active:not([disabled])) {
    --_bg: var(--win-subtle-fill-color-secondary);
    --_fg: var(--win-text-fill-color-secondary);
    --_pill-scale: 0.625;
  }
  :host([disabled]) {
    --_fg: var(--win-text-fill-color-disabled);
  }

  /* High contrast: WinUI's HighContrast ComboBoxItem brushes. */
  @media (forced-colors: active) {
    :host {
      forced-color-adjust: none;
      --_bg: transparent;
      --_fg: ButtonText;
      border-color: transparent;
    }
    .pill {
      background-color: HighlightText;
    }
    :host(:hover:not([disabled])),
    :host(:active:not([disabled])),
    :host(:state(selected)) {
      --_bg: Highlight;
      --_fg: HighlightText;
      border-color: transparent;
    }
    :host([disabled]) {
      --_bg: transparent;
      --_fg: GrayText;
    }
    :host([disabled]) .pill {
      background-color: GrayText;
    }
  }
`;
