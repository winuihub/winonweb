/**
 * Materials: Mica and Acrylic.
 *
 * Mica samples the desktop wallpaper, which a web page cannot do; WinUI itself falls
 * back to the solid base color when Mica is unavailable, so that is the web Mica.
 *
 * Acrylic is approximated with backdrop-filter: blur + saturation behind a tint. The
 * tint is WinUI's TintColor at TintLuminosityOpacity (the dominant layer of the real
 * recipe). The fallback is WinUI's own FallbackColor, used when backdrop-filter is
 * unsupported or transparency should be avoided.
 */
import { acrylic } from '../winui/snapshot.mjs';
import { argbToHex, withAlpha } from '../js/color.mjs';
import { ref } from './define.mjs';

const ACCENT_TOKEN = { Light3: 'accent-light-3', Light2: 'accent-light-2', Light1: 'accent-light-1', Base: 'accent-base',
  Dark1: 'accent-dark-1', Dark2: 'accent-dark-2', Dark3: 'accent-dark-3' };

/** Tint: the tint color at the luminosity opacity; literal for neutral, ref for accent. */
function tint({ TintColor, TintLuminosityOpacity }) {
  if (typeof TintColor === 'object') return ref(ACCENT_TOKEN[TintColor.accent], TintLuminosityOpacity);
  return withAlpha(argbToHex(TintColor), TintLuminosityOpacity);
}
const fallback = ({ FallbackColor }) =>
  typeof FallbackColor === 'object' ? ref(ACCENT_TOKEN[FallbackColor.accent]) : argbToHex(FallbackColor);

const ACRYLICS = [
  ['acrylic-background-fill-color-default', 'AcrylicBackgroundFillColorDefaultBrush', 'Flyouts, menus, tooltips (sees through to the desktop in WinUI; to the page here).'],
  ['acrylic-background-fill-color-base', 'AcrylicBackgroundFillColorBaseBrush', 'Darker acrylic for surfaces under other acrylic.'],
  ['acrylic-in-app-fill-color-default', 'AcrylicInAppFillColorDefaultBrush', 'In-app acrylic: navigation panes over content.'],
  ['acrylic-in-app-fill-color-base', 'AcrylicInAppFillColorBaseBrush', 'Darker in-app acrylic.'],
  ['accent-acrylic-background-fill-color-default', 'AccentAcrylicBackgroundFillColorDefaultBrush', 'Accent-tinted acrylic.'],
  ['accent-acrylic-background-fill-color-base', 'AccentAcrylicBackgroundFillColorBaseBrush', 'Darker accent-tinted acrylic.'],
];

const acrylicTokens = ACRYLICS.flatMap(([name, key, description]) => {
  const a = acrylic[key];
  if (!a) throw new Error(`Acrylic ${key} not in snapshot`);
  return [
    { name, group: ['material', 'acrylic'], type: 'color', light: tint(a.light), dark: tint(a.dark),
      hc: 'Canvas', winui: key.replace(/Brush$/, ''), description },
    { name: `${name}-fallback`, group: ['material', 'acrylic'], type: 'color', light: fallback(a.light), dark: fallback(a.dark),
      hc: 'Canvas', winui: `${key.replace(/Brush$/, '')}.FallbackColor`, description: 'Opaque fallback when blur is unavailable.' },
  ];
});

export default [
  { name: 'mica-background-fill-color', group: ['material', 'mica'], type: 'color', value: ref('solid-background-fill-color-base'),
    winui: 'SolidBackgroundFillColorBase', description: 'Window background. WinUI\'s Mica fallback.' },
  { name: 'mica-alt-background-fill-color', group: ['material', 'mica'], type: 'color', value: ref('solid-background-fill-color-base-alt'),
    winui: 'SolidBackgroundFillColorBaseAlt', description: 'Mica Alt (tabbed title bars) fallback.' },
  ...acrylicTokens,
  { name: 'acrylic-backdrop-filter', group: ['material', 'acrylic'], type: 'css', value: 'blur(30px) saturate(125%)',
    description: 'backdrop-filter for acrylic surfaces.' },
];
