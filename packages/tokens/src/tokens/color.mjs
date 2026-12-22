/**
 * Color tokens.
 *
 * Every theme color WinUI defines in its modern Fluent set becomes a token named after
 * its resource key (TextFillColorPrimary -> --win-text-fill-color-primary), with the
 * exact Light and Dark values from WinUI's generic.xaml (see ../winui/snapshot.mjs).
 */
import { colors, accentBrushes, gradients } from '../winui/snapshot.mjs';
import { argbToHex } from '../js/color.mjs';
import { DEFAULT_ACCENT } from '../js/accent.mjs';
import { kebab, ref, SYSTEM_COLORS } from './define.mjs';

/** Which docs/DTCG group a WinUI color key belongs to. */
function groupOf(key) {
  if (/^(Text|AccentText)/.test(key)) return 'text';
  if (/StrokeColor/.test(key)) return 'stroke';
  if (/^(CardBackground|Smoke|Layer|SolidBackground)/.test(key)) return 'background';
  if (/^SystemFillColor/.test(key)) return 'status';
  return 'fill';
}

/**
 * High contrast. WinUI's token-level HighContrast brushes are only half the story: its
 * control templates then swap accent surfaces to Highlight/HighlightText (e.g.
 * CheckBoxCheckBackgroundFillChecked -> SystemColorHighlightColor). Tokens here carry
 * that control-level intent so components opting out of forced colors get it right.
 */
const HC_OVERRIDES = {
  TextOnAccentFillColorPrimary: 'HighlightText',
  TextOnAccentFillColorSecondary: 'HighlightText',
  TextOnAccentFillColorDefault: 'HighlightText',
  TextOnAccentFillColorSelectedText: 'HighlightText',
  TextOnAccentAAFillColorPrimary: 'HighlightText',
  TextOnAccentAAFillColorSecondary: 'HighlightText',
  AccentFillColorDefaultBrush: 'Highlight',
  AccentFillColorSecondaryBrush: 'Highlight',
  AccentFillColorTertiaryBrush: 'Highlight',
  AccentFillColorSelectedTextBackgroundBrush: 'Highlight',
  AccentAAFillColorDefaultBrush: 'Highlight',
  AccentAAFillColorSecondaryBrush: 'Highlight',
  AccentAAFillColorTertiaryBrush: 'Highlight',
  AccentTextFillColorPrimaryBrush: 'LinkText',
  AccentTextFillColorSecondaryBrush: 'LinkText',
  AccentTextFillColorTertiaryBrush: 'LinkText',
};
const hcFor = (key, winuiSystemKey) => HC_OVERRIDES[key] ?? (winuiSystemKey ? SYSTEM_COLORS[winuiSystemKey] : undefined);

// --- Accent palette: the seven OS-provided colors every accent brush is built from ---

const ACCENT_STEPS = [
  ['light3', 'accent-light-3', 'SystemAccentColorLight3'],
  ['light2', 'accent-light-2', 'SystemAccentColorLight2'],
  ['light1', 'accent-light-1', 'SystemAccentColorLight1'],
  ['base', 'accent-base', 'SystemAccentColor'],
  ['dark1', 'accent-dark-1', 'SystemAccentColorDark1'],
  ['dark2', 'accent-dark-2', 'SystemAccentColorDark2'],
  ['dark3', 'accent-dark-3', 'SystemAccentColorDark3'],
];
const accentTokenOf = Object.fromEntries(ACCENT_STEPS.map(([step, name]) => [step === 'base' ? 'Base' : step[0].toUpperCase() + step.slice(1), name]));

const accentPalette = ACCENT_STEPS.map(([step, name, winui]) => ({
  name,
  group: ['color', 'accent'],
  type: 'color',
  value: DEFAULT_ACCENT[step],
  winui,
  description: `Accent palette step (${winui}). Windows 11 default; override to rebrand.`,
}));

// --- WinUI theme colors ------------------------------------------------------------

const themeColors = Object.entries(colors).map(([key, c]) => ({
  name: kebab(key),
  group: ['color', groupOf(key)],
  type: 'color',
  light: argbToHex(c.light),
  dark: argbToHex(c.dark),
  hc: hcFor(key, c.hc),
  winui: key,
}));

// --- Accent-derived brushes (AccentFillColorDefault, AccentTextFillColorPrimary, ...) ---

const accentRef = ({ accent, opacity }) => ref(accentTokenOf[accent], opacity);
const accentDerived = Object.entries(accentBrushes).map(([key, b]) => {
  const winui = key.replace(/Brush$/, '');
  return {
    name: kebab(winui),
    group: ['color', groupOf(winui)],
    type: 'color',
    light: accentRef(b.light),
    dark: accentRef(b.dark),
    hc: hcFor(key, b.hc),
    winui,
  };
});

// --- Elevation borders --------------------------------------------------------------
// WinUI draws control borders with 3px gradients; at 1px border width that is one
// edge in a second color. Which edge depends on the theme, so assert it against the
// snapshot rather than trusting a comment.

function secondaryEdge(brushKey, theme) {
  const g = gradients[brushKey][theme];
  // Unflipped, the first stop (offset 0) sits at the top edge; ScaleY -1 moves it to the bottom.
  return g.flippedY ? 'bottom' : 'top';
}
const edges = {
  control: { light: secondaryEdge('ControlElevationBorderBrush', 'light'), dark: secondaryEdge('ControlElevationBorderBrush', 'dark') },
  accent: { light: secondaryEdge('AccentControlElevationBorderBrush', 'light'), dark: secondaryEdge('AccentControlElevationBorderBrush', 'dark') },
  text: { light: secondaryEdge('TextControlElevationBorderBrush', 'light'), dark: secondaryEdge('TextControlElevationBorderBrush', 'dark') },
};
if (edges.control.light !== 'bottom' || edges.control.dark !== 'top' || edges.accent.light !== 'bottom'
  || edges.accent.dark !== 'bottom' || edges.text.light !== 'bottom' || edges.text.dark !== 'bottom') {
  throw new Error(`WinUI elevation border edges changed: ${JSON.stringify(edges)}; revisit color.mjs`);
}
// The circle's goes over the whole height: the first color to the middle, the second from 70%.
for (const theme of ['light', 'dark']) {
  const { mappingMode, flippedY, stops } = gradients.CircleElevationBorderBrush[theme];
  const at = Object.fromEntries(stops.map((s) => [s.color, s.offset]));
  if (mappingMode !== 'RelativeToBoundingBox' || flippedY || at.ControlStrokeColorDefault !== 0.5 || at.ControlStrokeColorSecondary !== 0.7)
    throw new Error(`WinUI CircleElevationBorderBrush changed (${theme}); revisit color.mjs and base.css`);
}

const elevation = (name, winui, value, description) => ({
  name, group: ['color', 'elevation-border'], type: 'color', ...value, winui, description,
});
const elevationBorders = [
  elevation('control-elevation-border-color', 'ControlElevationBorderBrush',
    { value: ref('control-stroke-color-default') }, 'Button-style border: left and right edges.'),
  elevation('control-elevation-border-color-top', 'ControlElevationBorderBrush',
    { light: ref('control-stroke-color-default'), dark: ref('control-stroke-color-secondary') },
    'Button-style border: top edge (lighter highlight in dark theme).'),
  elevation('control-elevation-border-color-bottom', 'ControlElevationBorderBrush',
    { light: ref('control-stroke-color-secondary'), dark: ref('control-stroke-color-default') },
    'Button-style border: bottom edge (darker shadow in light theme).'),
  elevation('accent-control-elevation-border-color', 'AccentControlElevationBorderBrush',
    { value: ref('control-stroke-color-on-accent-default') }, 'Accent button border: top, left and right edges.'),
  elevation('accent-control-elevation-border-color-bottom', 'AccentControlElevationBorderBrush',
    { value: ref('control-stroke-color-on-accent-secondary') }, 'Accent button border: bottom edge.'),
  elevation('text-control-elevation-border-color', 'TextControlElevationBorderBrush',
    { value: ref('control-stroke-color-default') }, 'Text input border: top, left and right edges.'),
  elevation('text-control-elevation-border-color-bottom', 'TextControlElevationBorderBrush',
    { value: ref('control-strong-stroke-color-default') }, 'Text input border: bottom edge (1px).'),
  elevation('text-control-elevation-border-color-focused-bottom', 'TextControlElevationBorderFocusedBrush',
    { value: ref('accent-fill-color-default') }, 'Focused text input: bottom edge (2px).'),
  elevation('circle-elevation-border-color-top', 'CircleElevationBorderBrush',
    { value: ref('control-stroke-color-default') }, 'Circle border: upper half. The class win-circle-elevation-border draws the whole.'),
  elevation('circle-elevation-border-color-bottom', 'CircleElevationBorderBrush',
    { value: ref('control-stroke-color-secondary') }, 'Circle border: from 70% down.'),
];

// --- Shadow colors ------------------------------------------------------------------
// WinUI renders depth with ThemeShadow, which has no color resource. These approximate
// it for CSS box-shadow, per theme (dark needs a denser shadow to read).

const shadow = (name, light, dark, description) => ({
  name, group: ['color', 'shadow'], type: 'color', light, dark, hc: 'transparent', description,
});
const shadowColors = [
  shadow('shadow-color-card', '#0000000a', '#00000021', 'Resting card.'),
  shadow('shadow-color-tooltip', '#00000024', '#00000042', 'Tooltip (ThemeShadow depth 16).'),
  // Fitted to the Gallery's Flyout over its page (coverage 1 - open/closed): 12% and 22%.
  shadow('shadow-color-flyout', '#0000001f', '#00000038', 'Flyout and menu (ThemeShadow depth 32, measured).'),
  shadow('shadow-color-dialog-key', '#00000030', '#0000005e', 'Dialog key light (ThemeShadow depth 128).'),
  shadow('shadow-color-dialog-ambient', '#00000026', '#0000005e', 'Dialog ambient light.'),
];

// Group the WinUI colors (stable sort keeps generic.xaml order inside each group).
const GROUP_ORDER = ['text', 'fill', 'stroke', 'background', 'status'];
const byGroup = (a, b) => GROUP_ORDER.indexOf(a.group[1]) - GROUP_ORDER.indexOf(b.group[1]);
const winuiColors = [...themeColors, ...accentDerived].sort(byGroup);

export default [...accentPalette, ...winuiColors, ...elevationBorders, ...shadowColors];
