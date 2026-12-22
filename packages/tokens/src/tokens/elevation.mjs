/**
 * Elevation: CSS box-shadows approximating WinUI's ThemeShadow at the depths WinUI's
 * own controls use. Colors are theme tokens (see shadow-color-* in color.mjs).
 */
import { ref } from './define.mjs';

const layer = (y, blur, color) => ({ x: '0px', y: `${y}px`, blur: `${blur}px`, spread: '0px', color: ref(color) });

export default [
  { name: 'elevation-card', value: [layer(2, 4, 'shadow-color-card')], description: 'Resting card.' },
  { name: 'elevation-tooltip', value: [layer(4, 8, 'shadow-color-tooltip')], winui: 'ToolTip',
    description: 'Tooltip (ThemeShadow depth 16).' },
  // Measured: the Gallery's Flyout shadow fits one Gaussian layer 8 down with a 9.7 (light)
  // or 8.7 (dark) blur; the old 0 8px 16px fitted five (light) and three (dark) times worse.
  { name: 'elevation-flyout', value: [layer(8, 10, 'shadow-color-flyout')], winui: 'Flyout',
    description: 'Flyouts, menus, drop-downs (ThemeShadow depth 32, measured on the Gallery Flyout).' },
  { name: 'elevation-dialog', value: [layer(32, 64, 'shadow-color-dialog-key'), layer(2, 21, 'shadow-color-dialog-ambient')],
    winui: 'ContentDialog', description: 'Dialogs (ThemeShadow depth 128).' },
].map((t) => ({ group: ['elevation'], type: 'shadow', ...t }));
