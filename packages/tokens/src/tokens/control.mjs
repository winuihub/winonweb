/**
 * Control metrics shared across controls, straight from WinUI's resources. Component-
 * specific sizes (a ToggleSwitch knob, a Slider thumb) belong to the components.
 */
import { px, thickness } from './define.mjs';

const t = (name, value, winui, description, type = 'dimension') => ({ name, group: ['control'], type, value, winui, description });

// WinUI pads a single line of 14px text whose natural line box is 19px (Segoe UI Variable
// ascent + descent), so a Button is 1 + 5 + 19 + 6 + 1 = 32. CSS lays the same text in the
// 20px Body line height, so the bottom padding is 1px less to keep the control 32px and
// the glyphs in the same place. Measured against the Gallery: identical ink position and
// height for Button and TextBox. Use these paddings with box-sizing: border-box.
const LINE_BOX = { bottomAdjust: -1 };
const LINE_NOTE = ' Bottom is 1px under WinUI\'s, for the 20px CSS line box; control height and text position match WinUI.';

export default [
  t('control-min-height', px('TextControlThemeMinHeight'), 'TextControlThemeMinHeight', 'Buttons, text inputs, combo boxes.'),
  t('control-font-size', px('ControlContentThemeFontSize'), 'ControlContentThemeFontSize', 'Text inside controls.'),
  t('control-icon-size', '16px', undefined, 'Glyph and icon size inside controls.'),
  t('button-padding', thickness('ButtonPadding', LINE_BOX), 'ButtonPadding', 'Button content padding.' + LINE_NOTE, 'css'),
  t('text-control-padding', thickness('TextControlThemePadding', LINE_BOX), 'TextControlThemePadding', 'Text input content padding.' + LINE_NOTE, 'css'),
  t('text-control-min-width', px('TextControlThemeMinWidth'), 'TextControlThemeMinWidth', 'Narrowest text input.'),
  t('checkbox-size', px('CheckBoxSize'), 'CheckBoxSize', 'CheckBox box size.'),
  t('checkbox-height', px('CheckBoxHeight'), 'CheckBoxHeight', 'CheckBox (and RadioButton) control height.'),
  t('checkbox-min-width', px('CheckBoxMinWidth'), 'CheckBoxMinWidth', 'Narrowest CheckBox, label included.'),
  // No bottom padding, so no line-box adjustment: the 32px height comes from checkbox-height.
  t('checkbox-padding', thickness('CheckBoxPadding'), 'CheckBoxPadding', 'Label padding: 8px from the box, 5px from the top.', 'css'),
  t('checkbox-glyph-size', px('CheckBoxGlyphSize'), 'CheckBoxGlyphSize', 'Check and dash glyph size.'),
  t('slider-track-height', px('SliderTrackThemeHeight'), 'SliderTrackThemeHeight', 'Slider track thickness.'),
  t('list-item-min-height', px('ListViewItemMinHeight'), 'ListViewItemMinHeight', 'List and grid items.'),
  t('navigation-item-min-height', px('NavigationViewItemOnLeftMinHeight'), 'NavigationViewItemOnLeftMinHeight', 'Left-pane navigation items.'),
  t('menu-item-padding', thickness('MenuFlyoutItemThemePadding', LINE_BOX), 'MenuFlyoutItemThemePadding', 'Menu item padding (the root generic.xaml value, 11,8,11,9). Same 19px text line as Button (by rule; not yet measured against the Gallery).' + LINE_NOTE, 'css'),
  t('flyout-padding', thickness('FlyoutContentPadding'), 'FlyoutContentPadding', 'Flyout content padding.', 'css'),
  t('flyout-min-width', px('FlyoutThemeMinWidth'), 'FlyoutThemeMinWidth', 'Narrowest flyout.'),
  t('flyout-max-width', px('FlyoutThemeMaxWidth'), 'FlyoutThemeMaxWidth', 'Widest flyout.'),
  t('tooltip-padding', thickness('ToolTipBorderPadding'), 'ToolTipBorderPadding', 'Tooltip padding.', 'css'),
  t('dialog-min-width', px('ContentDialogMinWidth'), 'ContentDialogMinWidth', 'Narrowest dialog.'),
  t('dialog-max-width', px('ContentDialogMaxWidth'), 'ContentDialogMaxWidth', 'Widest dialog.'),
  t('dialog-padding', thickness('ContentDialogPadding'), 'ContentDialogPadding', 'Dialog content padding.', 'css'),
];
