/**
 * Spacing: WinUI lays out on a 4px grid. Token names are the pixel value, so
 * `gap: var(--win-space-12)` reads the same as the WinUI guidance ("12px between ...").
 * The scale holds the values the WinUI Gallery Spacing page calls out, plus 2px for
 * hairline gaps.
 */
const STEPS = [0, 2, 4, 8, 12, 16, 20, 24, 32, 36, 40, 48, 56];

export default STEPS.map((n) => ({
  name: `space-${n}`,
  group: ['space'],
  type: 'dimension',
  value: `${n}px`,
}));
