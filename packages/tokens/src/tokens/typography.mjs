/**
 * Typography tokens: the WinUI type ramp (CaptionTextBlockStyle ... DisplayTextBlockStyle).
 *
 * Font sizes come from WinUI's *TextBlockFontSize resources; line heights and optical
 * sizes from the WinUI Gallery Typography page (they live in the TextBlock styles).
 *
 * Segoe UI Variable ships with Windows 11 as three named optical sizes. Elsewhere the
 * stacks fall back to Segoe UI (Windows 10), Selawik (Microsoft's open-source Segoe UI
 * metric match, if the app loads it) and then the platform UI font.
 */
import { metric, px, ref } from './define.mjs';

const FALLBACK = ['Segoe UI', 'Selawik', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'];

/*
 * Optical size. Segoe UI Variable is one variable font with an opsz axis (8 to 36). WinUI
 * draws text in XamlAutoFontFamily with automatic optical size, which DirectWrite takes
 * from the size in points: 12px -> opsz 9, 14px -> 10.5. Browsers cannot reproduce that:
 * font-optical-sizing: auto maps opsz to CSS px (12px -> 12), and system family names
 * ignore font-variation-settings (Chromium) or collapse all three named instances into
 * one face (Firefox).
 *
 * So each optical role is a document-level @font-face alias of the local font with its
 * opsz fixed by the font-variation-settings descriptor, which Chromium and Firefox honour
 * (tokens.css emits the rules; @font-face does not work inside a shadow root, but a
 * document-level face is usable from one). WebKit ignores the descriptor but honours the
 * named instance in local(), so each alias names the closest one. Off Windows the local()
 * source fails and the stack falls through to the next family.
 *
 * Measured advance of "Simple ToolTip" at 12px: opsz 8 (Small) 80.547, opsz 9 79.328,
 * opsz 10.5 (Text) 77.484; the WinUI Gallery about 79.5. At 20px and up the optical sizes
 * differ by under 0.2px over 150px, so one Display alias serves the larger ramp.
 */
/**
 * The icons off Windows: scripts/make-icon-font.py. After Segoe's fonts in the family, so that a
 * browser loads the file only where those are missing.
 */
const ICON_FONT = { family: 'WinOnWeb Icons', file: 'winonweb-icons.woff2' };

const face = (role, local, opsz) => ({ family: `WinOnWeb Segoe UI Variable ${role}`, local, opsz });

const family = (name, f, rest, description, winui) => ({
  name, group: ['font', 'family'], type: 'fontFamily', value: [f.family, f.local, ...rest, ...FALLBACK], face: f, description, winui,
});

const families = [
  family('font-family-small', face('Small', 'Segoe UI Variable Small', 8), ['Segoe UI Variable Text'],
    'The Small optical size (opsz 8). WinUI\'s TextBox engine draws typed text with it at any size.'),
  family('font-family-caption', face('Caption', 'Segoe UI Variable Small', 9), ['Segoe UI Variable Text'],
    '12px text (Caption): opsz 9, what WinUI picks for 9pt.'),
  family('font-family-text', face('Text', 'Segoe UI Variable Text', 10.5), [],
    'Body text (14px = 10.5pt = the Text optical size).', 'ContentControlThemeFontFamily'),
  family('font-family-display', face('Display', 'Segoe UI Variable Display', 36), ['Segoe UI Variable Text'],
    'Optical size for 20px and up (Subtitle and larger).'),
  {
    name: 'font-family-mono', group: ['font', 'family'], type: 'fontFamily',
    value: ['Cascadia Mono', 'Cascadia Code', 'Consolas', 'ui-monospace', 'SF Mono', 'Menlo', 'monospace'],
    description: 'Code.',
  },
  {
    name: 'font-family-icons', group: ['font', 'family'], type: 'fontFamily',
    value: [...metric('SymbolThemeFontFamily').split(',').map((s) => s.trim()), ICON_FONT.family],
    face: ICON_FONT,
    winui: 'SymbolThemeFontFamily',
    description: 'Glyph icons. Segoe\'s fonts are on Windows only; elsewhere ours has the icons of the controls and some common ones.',
  },
];

const weights = [
  { name: 'font-weight-regular', group: ['font', 'weight'], type: 'fontWeight', value: 400 },
  { name: 'font-weight-semibold', group: ['font', 'weight'], type: 'fontWeight', value: 600 },
];

// [style, size token, WinUI size key, line height, optical size, weight]
const RAMP = [
  ['caption', 'caption', 'CaptionTextBlockFontSize', 16, 'caption', 'regular'],
  ['body', 'body', 'BodyTextBlockFontSize', 20, 'text', 'regular'],
  ['body-strong', 'body', 'BodyTextBlockFontSize', 20, 'text', 'semibold'],
  ['body-large', 'body-large', 'BodyLargeTextBlockFontSize', 24, 'text', 'regular'],
  ['body-large-strong', 'body-large', 'BodyLargeTextBlockFontSize', 24, 'text', 'semibold'],
  ['subtitle', 'subtitle', 'SubtitleTextBlockFontSize', 28, 'display', 'semibold'],
  ['title', 'title', 'TitleTextBlockFontSize', 36, 'display', 'semibold'],
  ['title-large', 'title-large', 'TitleLargeTextBlockFontSize', 52, 'display', 'semibold'],
  ['display', 'display', 'DisplayTextBlockFontSize', 92, 'display', 'semibold'],
];

const sizes = [];
const lineHeights = [];
const seen = new Set();
for (const [, size, winuiKey, lineHeight] of RAMP) {
  if (seen.has(size)) continue;
  seen.add(size);
  sizes.push({ name: `font-size-${size}`, group: ['font', 'size'], type: 'dimension', value: px(winuiKey), winui: winuiKey });
  lineHeights.push({ name: `line-height-${size}`, group: ['font', 'line-height'], type: 'dimension', value: `${lineHeight}px` });
}

const toPascal = (s) => s.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase());
const styles = RAMP.map(([style, size, , , optical, weight]) => ({
  name: `type-${style}`,
  group: ['font', 'style'],
  type: 'typography',
  value: {
    fontFamily: ref(`font-family-${optical}`),
    fontSize: ref(`font-size-${size}`),
    lineHeight: ref(`line-height-${size}`),
    fontWeight: ref(`font-weight-${weight}`),
  },
  winui: `${toPascal(style)}TextBlockStyle`,
  description: 'CSS `font` shorthand: `font: var(--win-type-...)`.',
}));

export default [...families, ...weights, ...sizes, ...lineHeights, ...styles];
