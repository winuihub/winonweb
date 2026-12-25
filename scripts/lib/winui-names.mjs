/**
 * WinUI's names, where they are neither the web name in capitals (`pane-title`, PaneTitle) nor in the
 * description of the property ("On (WinUI IsOn)."). For the guide of the `build-native` skill, which
 * scripts/skills.mjs writes. Each name was looked up in the Windows App SDK's metadata.
 *
 * A key is a property, an event (`event:open` and `event:close` for those two) or `slot:<name>`. `null` leaves it out: it has nothing to do with WinUI.
 */

/** What a web name says that WinUI does not need: the app, or the control itself, takes care of it. */
export const EVERYWHERE = new Set([
  'disabled', 'name', 'value', 'required', 'label', 'defaultValue', 'defaultChecked', 'defaultSelected', 'fraction',
  'input', 'anchor', 'form', 'isDisabled', 'popupKind', 'shadowRootOptions', 'role', 'ariaHasPopup', 'items', 'options',
  'moreLabel', 'seeMoreLabel', 'seeLessLabel', 'backLabel', 'closeLabel', 'openPaneLabel', 'closePaneLabel', 'settingsLabel', 'searchLabel', 'queryLabel',
  'addLabel', 'addTooltip', 'addedLabel', 'closeTooltip', 'closeSelectedTooltip', 'scrollBackLabel', 'scrollForwardLabel',
  'chevronTooltip', 'valueText', 'target', 'rel', 'download', 'type', 'stepUp', 'stepDown', 'select', 'toggle', 'focus',
  'slot:header', 'slot:description',
]);

/** The XAML types, where they are not the tag's name. */
export const TYPES = {
  'win-auto-suggest-box-item': 'an item of `ItemsSource`, with an `ItemTemplate` for more than text',
  'win-breadcrumb-bar-item': 'an item of `ItemsSource`, with an `ItemTemplate` for more than text',
  'win-grid-view-group': 'a group of a `CollectionViewSource` with `IsSourceGrouped="True"`; the header is a `GroupStyle.HeaderTemplate`',
  'win-grid-view-item': 'an item of `ItemsSource`, drawn by a `DataTemplate` with `x:DataType`',
  'win-list-view-group': 'a group of a `CollectionViewSource` with `IsSourceGrouped="True"`; the header is a `GroupStyle.HeaderTemplate`',
  'win-list-view-item': 'an item of `ItemsSource`, drawn by a `DataTemplate` with `x:DataType`',
  'win-menu-flyout-item': '`MenuFlyoutItem`; `type="toggle"` is `ToggleMenuFlyoutItem`, and `type="radio"` is `RadioMenuFlyoutItem`',
};

const FLYOUT = {
  open: '`ShowAt(element)` and `Hide()`',
  trigger: '`click` is `Button.Flyout`; `contextmenu` is `UIElement.ContextFlyout`',
  placement: '`Placement`: `bottom-start` is `BottomEdgeAlignedLeft`, `bottom-end` is `BottomEdgeAlignedRight`, `left-start` is `LeftEdgeAlignedTop`, and so on',
  show: '`ShowAt(element)`',
};
const CHECKED = {
  checked: '`IsChecked`, a `bool?`',
  indeterminate: '`IsChecked = null`, with `IsThreeState`',
  change: '`Checked` and `Unchecked`, or `Click`',
};
const SELECTED = { selected: '`IsSelected`; better, the `SelectedItem` of the parent' };

export const NAMES = {
  'win-app-bar-button': { label: '`Label`', accelerator: '`KeyboardAccelerators`, which makes the shortcut work and shows it' },
  'win-app-bar-toggle-button': {
    ...CHECKED,
    label: '`Label`',
    accelerator: '`KeyboardAccelerators`, which makes the shortcut work and shows it',
  },
  'win-auto-suggest-box': {
    value: '`Text`',
    readOnly: null,
    'event:open': null,
    'event:close': null,
    change: '`TextChanged` or `QuerySubmitted`',
    'slot:': '`ItemsSource`',
  },
  'win-auto-suggest-box-item': { selected: null, data: null },
  'win-breadcrumb-bar': { 'slot:': '`ItemsSource`' },
  'win-breadcrumb-bar-item': { href: 'navigate in `ItemClicked`', click: '`BreadcrumbBar.ItemClicked`', 'slot:': null },
  'win-button': {
    appearance: '`Style`: `accent` is `{StaticResource AccentButtonStyle}`, `subtle` is `{StaticResource SubtleButtonStyle}`',
    'slot:icon': 'a horizontal `StackPanel` with `Spacing="8"`: a `FontIcon` of 16, then a `TextBlock`',
  },
  'win-calendar-date-picker': {
    dateStyle: '`DateFormat`, a pattern: `{}{day.integer} {month.abbreviated} {year.full}`. For the order of the user\'s region, take it from a `DateTimeFormatter`',
    value: '`Date`, a `DateTimeOffset?`',
    blackout: '`IsBlackout` of the day items, in `CalendarViewDayItemChanging`',
  },
  'win-calendar-view': {
    value: '`SelectedDates`',
    blackout: '`IsBlackout` of the day items, in `CalendarViewDayItemChanging`',
    displaychanged: null,
  },
  'win-checkbox': CHECKED,
  'win-combo-box': { value: '`SelectedItem`, or `SelectedValue` with `SelectedValuePath`', change: '`SelectionChanged`', 'slot:': '`Items` or `ItemsSource`' },
  'win-combo-box-item': SELECTED,
  'win-command-bar': { overflowedCommands: null },
  'win-content-dialog': {
    open: '`ShowAsync()` and `Hide()`; there is no property',
    show: '`await dialog.ShowAsync()`, after `dialog.XamlRoot = this.XamlRoot`',
    result: 'what `ShowAsync()` returns: `ContentDialogResult`',
    secondaryButtonDisabled: '`IsSecondaryButtonEnabled`, inverted',
    primaryButtonDisabled: '`IsPrimaryButtonEnabled`, inverted',
    'slot:heading': '`Title`',
    primarybuttonclick: '`PrimaryButtonClick`; `preventDefault()` is `args.Cancel = true`',
  },
  'win-date-picker': {
    dayFormat: '`DayFormat`, a pattern: `{}{day.integer} ({dayofweek.abbreviated})`',
    monthFormat: '`MonthFormat`, a pattern: `{}{month.abbreviated}`',
    yearFormat: '`YearFormat`, a pattern: `{}{year.abbreviated}`',
    change: '`SelectedDateChanged`',
    open: null,
    'event:open': null,
    'event:close': null,
    value: '`SelectedDate`, a `DateTimeOffset?`',
  },
  'win-drop-down-button': { 'slot:': '`Content`' },
  'win-flyout': FLYOUT,
  'win-hyperlink-button': { 'slot:icon': 'a `FontIcon` in the `Content`' },
  'win-info-badge': {
    icon: '`IconSource`',
    severity: '`Style`: for example `CriticalDotInfoBadgeStyle`, `CriticalValueInfoBadgeStyle` or `CriticalIconInfoBadgeStyle`; the others start with `Attention`, `Informational`, `Success` or `Caution`',
    severityIcon: 'the `...IconInfoBadgeStyle` of the severity',
  },
  'win-info-bar': { isVertical: null },
  'win-grid-view': { deselectAll: '`SelectedItems.Clear()`, or `SelectedItem = null`', 'slot:': '`ItemsSource`' },
  'win-grid-view-item': { ...SELECTED, 'slot:': 'the `DataTemplate`' },
  'win-grid-view-group': { header: null, 'slot:': null },
  'win-list-view': { deselectAll: '`SelectedItems.Clear()`, or `SelectedItem = null`', 'slot:': '`ItemsSource`' },
  'win-list-view-item': { ...SELECTED, 'slot:': 'the `DataTemplate`' },
  'win-list-view-group': { header: null, 'slot:': null },
  'win-menu-bar': { openItem: null, 'slot:': '`Items`' },
  'win-menu-bar-item': { text: '`Title`', isOpen: null, showMenu: null, hideMenu: null, 'slot:': '`Items`' },
  'win-menu-flyout': { ...FLYOUT, 'slot:': '`Items`' },
  'win-menu-flyout-item': {
    checked: '`IsChecked`',
    group: '`GroupName`',
    change: '`Click`',
    accelerator: '`KeyboardAccelerators`, which makes the shortcut work and shows it',
    'slot:': '`Text`',
  },
  'win-menu-flyout-sub-item': { subMenuOpen: null, openSubMenu: null, closeSubMenu: null, 'slot:': '`Items`' },
  'win-table-view': {
    sortedItems: null,
    selectedItem: '`SelectedItem`, which is read-only in WinUI',
    strings: null,
    columnresized: null,
    'slot:': '`Columns`',
    'slot:empty': '`EmptyTemplate`',
  },
  'win-table-view-column': {
    header: '`Header`',
    binding: '`Binding`',
    sortDirection: '`SortDirection`, which is read-only in WinUI',
  },
  'win-tree-view': { deselectAll: '`SelectedItems.Clear()`, or `SelectedItem = null`', 'slot:': '`RootNodes`, or `ItemsSource`' },
  'win-tree-view-item': {
    ...SELECTED,
    isPartlySelected: null,
    parentItem: '`TreeViewNode.Parent`',
    'slot:': '`TreeViewNode.Content` and `TreeViewNode.Children`',
  },
  'win-navigation-view': { 'slot:': '`Content`: a `Frame` that navigates to a `Page` for each item' },
  'win-navigation-view-item': { ...SELECTED, value: '`Tag`', click: null },
  'win-number-box': {
    validation: '`ValidationMode`: `overwrite` is `InvalidInputOverwritten`, `none` is `Disabled`',
    readOnly: null,
    change: '`ValueChanged`',
  },
  'win-password-box': { readOnly: null, change: '`PasswordChanged`', passwordRevealed: null },
  'win-progress-ring': { isIndeterminate: null },
  'win-radio-button': { ...CHECKED, change: '`Checked`', group: '`GroupName`' },
  'win-radio-group': { value: '`SelectedItem`', change: '`SelectionChanged`', 'slot:': '`Items` or `ItemsSource`' },
  'win-rating-control': { change: '`ValueChanged`' },
  'win-segmented': { appearance: '`Style`: `pivot` is `{StaticResource PivotSegmentedStyle}`, `button` is `{StaticResource ButtonSegmentedStyle}`' },
  'win-segmented-item': SELECTED,
  'win-selector-bar': { selectedIndex: '`SelectedItem`; there is no index' },
  'win-selector-bar-item': SELECTED,
  'win-settings-card': {
    icon: '`HeaderIcon`',
    actionIconVisible: '`IsActionIconVisible`, inverted',
    actionIconTooltip: '`ActionIconToolTip`',
  },
  'win-settings-expander': { icon: '`HeaderIcon`' },
  'win-slider': { change: '`ValueChanged`, which also comes while dragging' },
  'win-split-button': { openFlyout: '`Flyout.ShowAt(button)`', closeFlyout: '`Flyout.Hide()`' },
  'win-tab-view': {
    closeButtonOverlayMode: '`CloseButtonOverlayMode`: `pointer-over` is `OnPointerOver`',
    tabreorder: '`TabDragCompleted`, or a change of the `TabItemsSource`', addtabbuttonclick: '`AddTabButtonClick`' },
  'win-tab-view-item': {
    ...SELECTED,
    iconSrc: '`IconSource` with an `ImageIconSource`',
    headerSlot: '`Header`',
    iconSlot: '`IconSource`',
    tooltip: '`ToolTipService.ToolTip`',
    requestClose: null,
    closerequested: '`CloseRequested`',
  },
  'win-content-sizer': { htmlFor: '`TargetControl`, with `x:Bind`', input: null, change: null },
  'win-grid-splitter': { input: null, change: null },
  'win-property-sizer': { value: '`Binding`, with `x:Bind` and `Mode=TwoWay`', input: null, change: null },
  'win-title-bar': {
    heading: '`Title`',
    backButtonDisabled: '`IsBackButtonEnabled="False"`',
    paneToggleLabel: null,
    'slot:': '`Content`',
    'slot:icon': '`IconSource`',
  },
  'win-teaching-tip': { heroPlacement: '`HeroContentPlacement`' },
  'win-text-box': { value: '`Text`', type: '`InputScope`', change: '`TextChanged`, or `LostFocus` for when it is finished' },
  'win-time-picker': { change: '`SelectedTimeChanged`', open: null, 'event:open': null, 'event:close': null, value: '`SelectedTime`, a `TimeSpan?`' },
  'win-toggle-button': { ...CHECKED, 'slot:icon': 'a `FontIcon` in the `Content`' },
  'win-toggle-split-button': { checked: '`IsChecked`', openFlyout: '`Flyout.ShowAt(button)`', closeFlyout: '`Flyout.Hide()`' },
  'win-toggle-switch': { change: '`Toggled`', 'slot:on': '`OnContent`', 'slot:off': '`OffContent`' },
  'win-tooltip': {
    htmlFor: '`ToolTipService.ToolTip` on the element it is about',
    open: null,
    'event:open': null,
    'event:close': null,
    owner: null,
    show: null,
    hide: null,
    placement: '`ToolTipService.Placement`',
    'slot:': null,
  },
};
