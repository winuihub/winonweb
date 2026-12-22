import { describe, expect, it } from 'vitest';
import './helpers.js'; // loads the tokens

/**
 * The icons inside the controls come from Segoe's icon fonts on Windows, and from WinOnWeb Icons
 * elsewhere. `npm run check:controls` says whether that font has each icon that is used.
 */
const ICONS = {
  ChevronDown: '\uE70D', ChevronUp: '\uE70E', Add: '\uE710', Cancel: '\uE711', More: '\uE712',
  Search: '\uE721', CheckMark: '\uE73E', Clear: '\uE894', RadioBullet: '\uE915',
  ChevronLeft: '\uE973', ChevronRight: '\uE974', Reveal: '\uF78D', Circle: '\uF136', Info: '\uF13F',
};

/** How much of a 32px square the text covers. */
function ink(font: string, text: string): number {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const c = canvas.getContext('2d')!;
  c.font = font;
  c.textBaseline = 'alphabetic';
  c.fillText(text, 0, 32);
  const { data } = c.getImageData(0, 0, 32, 32);
  let sum = 0;
  for (let i = 3; i < data.length; i += 4) sum += data[i]! / 255;
  return sum / (32 * 32);
}

describe('the icon font', () => {
  const family = () => getComputedStyle(document.documentElement).getPropertyValue('--win-font-family-icons');

  it('comes last, so that Windows keeps its own icons', () => {
    expect(family().split(',').map((f) => f.trim().replaceAll(/["']/g, ''))).toEqual([
      'Segoe Fluent Icons', 'Segoe MDL2 Assets', 'WinOnWeb Icons',
    ]);
  });

  it('loads, and draws every icon with the size that it has in WinUI', async () => {
    expect(await document.fonts.load('32px "WinOnWeb Icons"', ICONS.Add)).toHaveLength(1);
    for (const [name, icon] of Object.entries(ICONS)) {
      const ours = ink('32px "WinOnWeb Icons"', icon);
      expect(ours, name).toBeGreaterThan(0.005);
      // With the whole list: Segoe's on Windows, ours elsewhere. About the same either way.
      expect(Math.abs(ink(`32px ${family()}`, icon) - ours), name).toBeLessThan(0.03);
    }
    // Each is as wide as the square, as Segoe's are.
    const c = document.createElement('canvas').getContext('2d')!;
    c.font = '32px "WinOnWeb Icons"';
    expect(c.measureText(Object.values(ICONS).join('')).width).toBeCloseTo(32 * Object.keys(ICONS).length, 1);
  });
});
