/**
 * Shape tokens: corner radii, stroke widths and the focus visual.
 */
import { metric, ref } from './define.mjs';

const radius = (key) => `${metric(key).split(',')[0]}px`;

const corners = [
  { name: 'corner-radius-control', value: radius('ControlCornerRadius'), winui: 'ControlCornerRadius',
    description: 'In-page elements: controls, list backplates.' },
  { name: 'corner-radius-overlay', value: radius('OverlayCornerRadius'), winui: 'OverlayCornerRadius',
    description: 'Top-level containers: windows, flyouts, cards, dialogs.' },
  { name: 'corner-radius-none', value: '0px', description: 'Straight edges that meet other straight edges.' },
  { name: 'corner-radius-circle', value: '9999px', description: 'Circles and pills.' },
].map((t) => ({ group: ['shape', 'corner-radius'], type: 'dimension', ...t }));

const focusTextBorder = metric('TextControlBorderThemeThicknessFocused').split(',').map(Number);

const strokes = [
  { name: 'stroke-width-default', value: `${metric('ButtonBorderThemeThickness')}px`, winui: 'ButtonBorderThemeThickness',
    description: 'Control and card borders.' },
  { name: 'stroke-width-text-control-focused-bottom', value: `${focusTextBorder[3]}px`,
    winui: 'TextControlBorderThemeThicknessFocused', description: 'Bottom border of a focused text input.' },
  // FrameworkElement focus visual: 2px primary (outer) + 1px secondary (inner) stroke,
  // drawn outside the control (FocusVisualMargin -3).
  { name: 'focus-stroke-width-outer', value: '2px', winui: 'FocusVisualPrimaryThickness' },
  { name: 'focus-stroke-width-inner', value: '1px', winui: 'FocusVisualSecondaryThickness' },
].map((t) => ({ group: ['shape', 'stroke-width'], type: 'dimension', ...t }));

// WinUI's focus rectangle is two strokes that do not overlap: the 1px inner one
// (translucent: #B3FFFFFF light, #B3000000 dark) blends with whatever lies under it, and
// the 2px outer one sits outside it. The Gallery shows the inner stroke at 253 over a
// 249 menu and 13 over a 43 dialog. Two stacked spread shadows would put the inner
// stroke over the outer one instead (187 and 76), so the token is the inner stroke only,
// as a spread shadow, and the outer stroke is an outline 1px out (base.css,
// .win-focus-ring). The outline also stays in forced-colors mode, which drops shadows.
const focusRing = {
  name: 'focus-ring',
  group: ['shape', 'focus'],
  type: 'shadow',
  value: [
    { x: '0px', y: '0px', blur: '0px', spread: ref('focus-stroke-width-inner'), color: ref('focus-stroke-color-inner') },
  ],
  winui: 'FocusVisual',
  description:
    "WinUI focus visual's 1px inner stroke, as box-shadow. Pair with outline: var(--win-focus-stroke-width-outer) solid var(--win-focus-stroke-color-outer); outline-offset: var(--win-focus-stroke-width-inner) for the outer stroke.",
};

export default [...corners, ...strokes, focusRing];
