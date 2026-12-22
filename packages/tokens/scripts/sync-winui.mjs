#!/usr/bin/env node
/**
 * Snapshot the WinUI values this package is built from into src/winui/snapshot.mjs.
 *
 * Input is the folder produced by the reference extractor
 * (ref/winui3/tools/extract_winui_resources.py, kept beside this repo), which holds
 * theme-resources.json and global-resources.json pulled from WinUI's generic.xaml.
 *
 *   npm run sync:winui -- <path-to>/ref/winui3/winappsdk-winui-<ver>
 *
 * The snapshot is committed, so building the package never needs the reference
 * folder; re-run this only when moving to a newer WinUI.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const refDir = process.argv[2];
if (!refDir) {
  console.error('usage: node scripts/sync-winui.mjs <ref/winui3/winappsdk-winui-VERSION>');
  process.exit(2);
}
const themesDoc = JSON.parse(readFileSync(join(refDir, 'theme-resources.json'), 'utf8'));
const globalDoc = JSON.parse(readFileSync(join(refDir, 'global-resources.json'), 'utf8'));
const T = themesDoc.themes;
const G = globalDoc.resources;

const REF_RE = /^\{(?:StaticResource|ThemeResource)\s+([^}\s]+)\s*\}$/;
const refKey = (s = '') => (REF_RE.exec(s.trim()) || [])[1] ?? null;

/** '#RGB' | '#RRGGBB' | '#AARRGGBB' -> '#AARRGGBB' (WinUI order, upper-case). */
function argb(text) {
  let h = text.trim().replace(/^#/, '');
  if (h.length === 6) h = 'FF' + h;
  if (!/^[0-9a-f]{8}$/i.test(h)) throw new Error(`not a color literal: ${text}`);
  return '#' + h.toUpperCase();
}

/** HighContrast value of `<key>Brush`: a WinUI system color key, 'Transparent', or null. */
function hcOf(brushKey) {
  const rec = T.HighContrast[brushKey];
  if (!rec) return null;
  const c = rec.attrs?.Color ?? '';
  if (c === 'Transparent') return 'Transparent';
  if (rec.type === 'StaticResource') return refKey(`{StaticResource ${rec.attrs.ResourceKey}}`);
  return refKey(c);
}

// 1. Theme colors: the modern Fluent fill/stroke set (excludes the legacy UWP
//    System* palette and the Temporary* placeholders).
const colors = {};
for (const [key, rec] of Object.entries(T.Light)) {
  if (rec.type !== 'Color' || !/FillColor|StrokeColor/.test(key) || /^Temporary/.test(key)) continue;
  const dark = T.Dark[key];
  if (!dark || dark.type !== 'Color') throw new Error(`${key} has no Dark color`);
  colors[key] = { light: argb(rec.value), dark: argb(dark.value), hc: hcOf(key + 'Brush') };
}

// 2. Brushes whose color comes from the OS accent palette.
const ACCENT = /^\{ThemeResource (SystemAccentColor(?:Light[123]|Dark[123])?)\}$/;
const accentStep = (s) => {
  const m = ACCENT.exec(s ?? '');
  return m ? m[1].replace('SystemAccentColor', '') || 'Base' : null;
};
const accentBrushes = {};
for (const [key, rec] of Object.entries(T.Light)) {
  if (rec.type !== 'SolidColorBrush' || !key.endsWith('Brush')) continue;
  if (/^(SystemControl|SystemColor|ContentDialog)/.test(key)) continue;
  const l = accentStep(rec.attrs?.Color);
  if (!l) continue;
  const d = T.Dark[key].attrs;
  const entry = (attrs) => {
    const step = accentStep(attrs.Color);
    if (!step) throw new Error(`${key}: expected an accent color, got ${attrs.Color}`);
    return attrs.Opacity ? { accent: step, opacity: Number(attrs.Opacity) } : { accent: step };
  };
  accentBrushes[key] = { light: entry(rec.attrs), dark: entry(d), hc: hcOf(key) };
}

// 3. Acrylic materials.
const acrylic = {};
for (const [key, rec] of Object.entries(T.Light)) {
  if (rec.type !== 'AcrylicBrush' || !/FillColor/.test(key)) continue;
  const norm = (a) => {
    const out = {};
    for (const [k, v] of Object.entries(a)) {
      if (k.endsWith('Color')) out[k] = accentStep(v) ? { accent: accentStep(v) } : argb(v);
      else out[k] = Number(v);
    }
    return out;
  };
  acrylic[key] = { light: norm(rec.attrs), dark: norm(T.Dark[key].attrs) };
}

// 4. Elevation border gradients: which stroke sits on which edge, per theme.
const gradients = {};
for (const key of ['ControlElevationBorderBrush', 'CircleElevationBorderBrush',
  'AccentControlElevationBorderBrush', 'TextControlElevationBorderBrush']) {
  gradients[key] = {};
  for (const theme of ['Light', 'Dark']) {
    const rec = T[theme][key];
    gradients[key][theme.toLowerCase()] = {
      mappingMode: rec.attrs.MappingMode,
      endPoint: rec.attrs.EndPoint,
      flippedY: rec.relativeTransform?.ScaleY === '-1',
      stops: rec.stops
        .map((s) => ({ offset: Number(s.Offset), color: refKey(s.Color) }))
        .sort((a, b) => a.offset - b.offset),
    };
  }
}

// 5. Metrics: sizes, paddings, type ramp, motion. Looked up at the root of generic.xaml
//    first, then in the Light theme dictionary (where WinUI keeps many of them). Order
//    matters: 13 keys are defined in both places with different values, and a
//    dictionary's own keys win over its ThemeDictionaries, so the root value is the one
//    WinUI renders (the Gallery draws the ComboBox border at the root's 1 DIP, not the
//    theme copy's 2). Of the keys below, MenuFlyoutItemThemePadding is affected.
const METRIC_KEYS = [
  'ControlCornerRadius', 'OverlayCornerRadius',
  'ButtonPadding', 'ButtonBorderThemeThickness',
  'TextControlThemePadding', 'TextControlThemeMinHeight', 'TextControlThemeMinWidth',
  'TextControlBorderThemeThickness', 'TextControlBorderThemeThicknessFocused',
  'ControlContentThemeFontSize', 'ContentControlFontSize',
  'CheckBoxSize', 'CheckBoxHeight', 'CheckBoxMinWidth', 'CheckBoxPadding', 'CheckBoxGlyphSize',
  'SliderTrackThemeHeight', 'ComboBoxMinHeight',
  'ListViewItemMinHeight', 'NavigationViewItemOnLeftMinHeight', 'MenuFlyoutItemThemePadding',
  'FlyoutContentPadding', 'FlyoutThemeMinWidth', 'FlyoutThemeMaxWidth', 'ToolTipBorderPadding',
  'ContentDialogMinWidth', 'ContentDialogMaxWidth', 'ContentDialogPadding',
  'CaptionTextBlockFontSize', 'BodyTextBlockFontSize', 'BodyLargeTextBlockFontSize',
  'SubtitleTextBlockFontSize', 'TitleTextBlockFontSize', 'TitleLargeTextBlockFontSize',
  'DisplayTextBlockFontSize', 'SymbolThemeFontFamily',
  'ControlFasterAnimationDuration', 'ControlFastAnimationDuration',
  'ControlNormalAnimationDuration', 'ControlFastOutSlowInKeySpline',
];
const metrics = {};
for (const key of METRIC_KEYS) {
  const rec = G[key] ?? T.Light[key];
  if (!rec) throw new Error(`metric ${key} not found`);
  metrics[key] = { type: rec.type, value: rec.value };
}

const sortObj = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
const json = (o) => JSON.stringify(o, null, 2);
const meta = themesDoc.meta ?? {};
const out = `// GENERATED by scripts/sync-winui.mjs - do not edit by hand.
// Source: ${meta.label ?? 'WinUI generic.xaml'} (${String(meta.source ?? '').replace(/\\/g, '/').replace(/^.*?\/(ref\/)/, '$1')})
// Colors are WinUI #AARRGGBB. 'hc' is the HighContrast brush's system color key.

export const source = ${json({ label: meta.label ?? null })};

// colors and accentBrushes keep generic.xaml's order (Primary, Secondary, Tertiary, ...).
export const colors = ${json(colors)};

export const accentBrushes = ${json(accentBrushes)};

export const acrylic = ${json(sortObj(acrylic))};

export const gradients = ${json(gradients)};

export const metrics = ${json(metrics)};
`;
const target = resolve(here, '../src/winui/snapshot.mjs');
writeFileSync(target, out.replace(/\r\n/g, '\n'));
console.log(`wrote ${target}: ${Object.keys(colors).length} colors, ${Object.keys(accentBrushes).length} accent brushes, ` +
  `${Object.keys(acrylic).length} acrylics, ${Object.keys(gradients).length} gradients, ${Object.keys(metrics).length} metrics`);
