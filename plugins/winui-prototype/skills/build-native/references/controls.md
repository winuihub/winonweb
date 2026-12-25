# WinUI's names

For WinOnWeb 0.1.0-beta.5. Written by a script: do not edit.

What is not listed has the same name in WinUI, in capitals: `pane-title` is `PaneTitle`.
Values too: `left-compact` is `LeftCompact`. "Inverted" means that the web attribute turns the property off:
`no-settings` is `IsSettingsVisible="False"`.

These are the same everywhere, and are not repeated:

| Web | WinUI |
| --- | --- |
| `disabled` | `IsEnabled="False"` |
| `label`, `aria-label` | `AutomationProperties.Name` |
| `icon="&#xE80F;"` | `Icon` with `<FontIcon Glyph="&#xE80F;" />`, unless the list says otherwise |
| `header`, `description`, and their slots | `Header`, `Description` |
| `<win-tooltip>` in a control | `ToolTipService.ToolTip="..."` on it |
| `anchor="id"` | the flyout goes in the element's `Flyout` or `ContextFlyout`; for a TeachingTip, `Target="{x:Bind Name}"` |
| `input` event | the change event of the control; for `x:Bind` of a text, `UpdateSourceTrigger=PropertyChanged` |
| `name`, `value` on a check box, `required`, `<form>` | nothing: keep the value in the view model and check it there |
| words such as `close-label`, `more-label`, `add-tooltip` | nothing: WinUI has them, in the user's language |

## `win-app-bar-button`: `AppBarButton`

- `label`: `Label`
- `accelerator`: `KeyboardAccelerators`, which makes the shortcut work and shows it

## `win-app-bar-separator`: `AppBarSeparator`

## `win-app-bar-toggle-button`: `AppBarToggleButton`

- `checked`: `IsChecked`, a `bool?`
- `label`: `Label`
- `accelerator`: `KeyboardAccelerators`, which makes the shortcut work and shows it
- event `change`: `Checked` and `Unchecked`, or `Click`

## `win-auto-suggest-box`: `AutoSuggestBox`

- `value`: `Text`
- `open`: `IsSuggestionListOpen`
- `placeholder`: `PlaceholderText`
- event `change`: `TextChanged` or `QuerySubmitted`
- its content: `ItemsSource`

## `win-auto-suggest-box-item`: an item of `ItemsSource`, with an `ItemTemplate` for more than text

## `win-breadcrumb-bar`: `BreadcrumbBar`

- event `itemclick`: `ItemClicked`
- its content: `ItemsSource`

## `win-breadcrumb-bar-item`: an item of `ItemsSource`, with an `ItemTemplate` for more than text

- `href`: navigate in `ItemClicked`
- event `click`: `BreadcrumbBar.ItemClicked`

## `win-button`: `Button`

- `appearance`: `Style`: `accent` is `{StaticResource AccentButtonStyle}`, `subtle` is `{StaticResource SubtleButtonStyle}`
- slot `icon`: a horizontal `StackPanel` with `Spacing="8"`: a `FontIcon` of 16, then a `TextBlock`

## `win-calendar-date-picker`: `CalendarDatePicker`

- `placeholder`: `PlaceholderText`
- `open`: `IsCalendarOpen`
- `min`: `MinDate`
- `max`: `MaxDate`
- `date-style`: `DateFormat`, a pattern: `{}{day.integer} {month.abbreviated} {year.full}`. For the order of the user's region, take it from a `DateTimeFormatter`
- `no-today-highlight`: `IsTodayHighlighted`, inverted
- `no-out-of-scope`: `IsOutOfScopeEnabled`, inverted
- `group-labels`: `IsGroupLabelVisible`
- `blackout`: `IsBlackout` of the day items, in `CalendarViewDayItemChanging`
- `value`: `Date`, a `DateTimeOffset?`
- event `change`: `DateChanged`
- event `open`: `Opened`
- event `close`: `Closed`

## `win-calendar-view`: `CalendarView`

- `min`: `MinDate`
- `max`: `MaxDate`
- `no-today-highlight`: `IsTodayHighlighted`, inverted
- `no-out-of-scope`: `IsOutOfScopeEnabled`, inverted
- `group-labels`: `IsGroupLabelVisible`
- `blackout`: `IsBlackout` of the day items, in `CalendarViewDayItemChanging`
- `value`: `SelectedDates`
- event `change`: `SelectedDatesChanged`

## `win-checkbox`: `CheckBox`

- `checked`: `IsChecked`, a `bool?`
- `indeterminate`: `IsChecked = null`, with `IsThreeState`
- `three-state`: `IsThreeState`
- event `change`: `Checked` and `Unchecked`, or `Click`

## `win-combo-box`: `ComboBox`

- `open`: `IsDropDownOpen`
- `placeholder`: `PlaceholderText`
- `editable`: `IsEditable`
- `value`: `SelectedItem`, or `SelectedValue` with `SelectedValuePath`
- event `change`: `SelectionChanged`
- event `open`: `DropDownOpened`
- event `close`: `DropDownClosed`
- its content: `Items` or `ItemsSource`

## `win-combo-box-item`: `ComboBoxItem`

- `selected`: `IsSelected`; better, the `SelectedItem` of the parent

## `win-command-bar`: `CommandBar`

- `open`: `IsOpen`
- `sticky`: `IsSticky`
- `no-dynamic-overflow`: `IsDynamicOverflowEnabled`, inverted
- event `open`: `Opened`
- event `close`: `Closed`
- its content: `PrimaryCommands`
- slot `secondary`: `SecondaryCommands`

## `win-content-dialog`: `ContentDialog`

- `open`: `ShowAsync()` and `Hide()`; there is no property
- `heading`: `Title`
- `primary-button-disabled`: `IsPrimaryButtonEnabled`, inverted
- `secondary-button-disabled`: `IsSecondaryButtonEnabled`, inverted
- `full-size`: `FullSizeDesired`
- `show()`: `await dialog.ShowAsync()`, after `dialog.XamlRoot = this.XamlRoot`
- `result`: what `ShowAsync()` returns: `ContentDialogResult`
- event `primarybuttonclick`: `PrimaryButtonClick`; `preventDefault()` is `args.Cancel = true`
- slot `heading`: `Title`

## `win-content-sizer`: `ContentSizer`

- `drag-inverted`: `IsDragInverted`
- `for`: `TargetControl`, with `x:Bind`
- `no-thumb`: `IsThumbVisible`, inverted

## `win-date-picker`: `DatePicker`

- `no-day`: `DayVisible`, inverted
- `no-month`: `MonthVisible`, inverted
- `no-year`: `YearVisible`, inverted
- `day-format`: `DayFormat`, a pattern: `{}{day.integer} ({dayofweek.abbreviated})`
- `month-format`: `MonthFormat`, a pattern: `{}{month.abbreviated}`
- `year-format`: `YearFormat`, a pattern: `{}{year.abbreviated}`
- `value`: `SelectedDate`, a `DateTimeOffset?`
- event `change`: `SelectedDateChanged`

## `win-drop-down-button`: `DropDownButton`

- its content: `Content`

## `win-expander`: `Expander`

- `expanded`: `IsExpanded`

## `win-flyout`: `Flyout`

- `open`: `ShowAt(element)` and `Hide()`
- `placement`: `Placement`: `bottom-start` is `BottomEdgeAlignedLeft`, `bottom-end` is `BottomEdgeAlignedRight`, `left-start` is `LeftEdgeAlignedTop`, and so on
- `trigger`: `click` is `Button.Flyout`; `contextmenu` is `UIElement.ContextFlyout`
- `show()`: `ShowAt(element)`
- event `open`: `Opened`
- event `close`: `Closed`

## `win-grid-splitter`: `GridSplitter`

- `no-thumb`: `IsThumbVisible`, inverted

## `win-grid-view`: `GridView`

- `item-click-enabled`: `IsItemClickEnabled`
- `no-check-boxes`: `IsMultiSelectCheckBoxEnabled`, inverted
- `no-selection-follows-focus`: `SingleSelectionFollowsFocus`, inverted
- `no-item-transitions`: `ItemContainerTransitions`, inverted
- `deselectAll()`: `SelectedItems.Clear()`, or `SelectedItem = null`
- its content: `ItemsSource`

## `win-grid-view-group`: a group of a `CollectionViewSource` with `IsSourceGrouped="True"`; the header is a `GroupStyle.HeaderTemplate`

## `win-grid-view-item`: an item of `ItemsSource`, drawn by a `DataTemplate` with `x:DataType`

- `selected`: `IsSelected`; better, the `SelectedItem` of the parent
- its content: the `DataTemplate`

## `win-hyperlink-button`: `HyperlinkButton`

- `href`: `NavigateUri`
- slot `icon`: a `FontIcon` in the `Content`

## `win-info-badge`: `InfoBadge`

- `icon`: `IconSource`
- `severity`: `Style`: for example `CriticalDotInfoBadgeStyle`, `CriticalValueInfoBadgeStyle` or `CriticalIconInfoBadgeStyle`; the others start with `Attention`, `Informational`, `Success` or `Caution`
- `severity-icon`: the `...IconInfoBadgeStyle` of the severity
- slot `icon`: `IconSource`

## `win-info-bar`: `InfoBar`

- `open`: `IsOpen`
- `heading`: `Title`
- `no-close`: `IsClosable`, inverted
- `no-icon`: `IsIconVisible`, inverted
- slot `action`: `ActionButton`
- slot `icon`: `IconSource`

## `win-list-view`: `ListView`

- `item-click-enabled`: `IsItemClickEnabled`
- `no-check-boxes`: `IsMultiSelectCheckBoxEnabled`, inverted
- `no-selection-follows-focus`: `SingleSelectionFollowsFocus`, inverted
- `no-item-transitions`: `ItemContainerTransitions`, inverted
- `deselectAll()`: `SelectedItems.Clear()`, or `SelectedItem = null`
- its content: `ItemsSource`

## `win-list-view-group`: a group of a `CollectionViewSource` with `IsSourceGrouped="True"`; the header is a `GroupStyle.HeaderTemplate`

## `win-list-view-item`: an item of `ItemsSource`, drawn by a `DataTemplate` with `x:DataType`

- `selected`: `IsSelected`; better, the `SelectedItem` of the parent
- its content: the `DataTemplate`

## `win-menu-bar`: `MenuBar`

- its content: `Items`

## `win-menu-bar-item`: `MenuBarItem`

- `text`: `Title`
- its content: `Items`

## `win-menu-flyout`: `MenuFlyout`

- `open`: `ShowAt(element)` and `Hide()`
- `placement`: `Placement`: `bottom-start` is `BottomEdgeAlignedLeft`, `bottom-end` is `BottomEdgeAlignedRight`, `left-start` is `LeftEdgeAlignedTop`, and so on
- `trigger`: `click` is `Button.Flyout`; `contextmenu` is `UIElement.ContextFlyout`
- `show()`: `ShowAt(element)`
- event `open`: `Opened`
- event `close`: `Closed`
- its content: `Items`

## `win-menu-flyout-item`: `MenuFlyoutItem`; `type="toggle"` is `ToggleMenuFlyoutItem`, and `type="radio"` is `RadioMenuFlyoutItem`

- `checked`: `IsChecked`
- `group`: `GroupName`
- `accelerator`: `KeyboardAccelerators`, which makes the shortcut work and shows it
- event `change`: `Click`
- its content: `Text`

## `win-menu-flyout-separator`: `MenuFlyoutSeparator`

## `win-menu-flyout-sub-item`: `MenuFlyoutSubItem`

- its content: `Items`

## `win-navigation-view`: `NavigationView`

- `pane-closed`: `IsPaneOpen`, inverted
- `no-pane`: `IsPaneVisible`, inverted
- `no-pane-toggle`: `IsPaneToggleButtonVisible`, inverted
- `no-settings`: `IsSettingsVisible`, inverted
- `back-button`: `IsBackButtonVisible`
- `back-enabled`: `IsBackEnabled`
- `no-always-show-header`: `AlwaysShowHeader`, inverted
- its content: `Content`: a `Frame` that navigates to a `Page` for each item
- slot `menu`: `MenuItems`
- slot `footer-menu`: `FooterMenuItems`

## `win-navigation-view-item`: `NavigationViewItem`

- `selected`: `IsSelected`; better, the `SelectedItem` of the parent
- `expanded`: `IsExpanded`
- `no-select`: `SelectsOnInvoked`, inverted
- `value`: `Tag`
- slot `menu`: `MenuItems`

## `win-navigation-view-item-header`: `NavigationViewItemHeader`

## `win-navigation-view-item-separator`: `NavigationViewItemSeparator`

## `win-number-box`: `NumberBox`

- `min`: `Minimum`
- `max`: `Maximum`
- `step`: `SmallChange`
- `spin-buttons`: `SpinButtonPlacementMode`
- `wrap`: `IsWrapEnabled`
- `validation`: `ValidationMode`: `overwrite` is `InvalidInputOverwritten`, `none` is `Disabled`
- `formatter`: `NumberFormatter`
- `placeholder`: `PlaceholderText`
- event `change`: `ValueChanged`

## `win-password-box`: `PasswordBox`

- `reveal-mode`: `PasswordRevealMode`
- `placeholder`: `PlaceholderText`
- event `change`: `PasswordChanged`

## `win-progress-bar`: `ProgressBar`

- `min`: `Minimum`
- `max`: `Maximum`
- `indeterminate`: `IsIndeterminate`
- `paused`: `ShowPaused`
- `error`: `ShowError`

## `win-progress-ring`: `ProgressRing`

- `min`: `Minimum`
- `max`: `Maximum`
- `indeterminate`: `IsIndeterminate`
- `inactive`: `IsActive`, inverted

## `win-property-sizer`: `PropertySizer`

- `drag-inverted`: `IsDragInverted`
- `value`: `Binding`, with `x:Bind` and `Mode=TwoWay`
- `min`: `Minimum`
- `max`: `Maximum`
- `no-thumb`: `IsThumbVisible`, inverted

## `win-radio-button`: `RadioButton`

- `checked`: `IsChecked`, a `bool?`
- `group`: `GroupName`
- event `change`: `Checked`

## `win-radio-group`: `RadioButtons`

- `value`: `SelectedItem`
- event `change`: `SelectionChanged`
- its content: `Items` or `ItemsSource`

## `win-rating-control`: `RatingControl`

- `no-clear`: `IsClearEnabled`, inverted
- `readonly`: `IsReadOnly`
- event `change`: `ValueChanged`

## `win-segmented`: `Segmented`

- `appearance`: `Style`: `pivot` is `{StaticResource PivotSegmentedStyle}`, `button` is `{StaticResource ButtonSegmentedStyle}`
- its content: `Items`

## `win-segmented-item`: `SegmentedItem`

- `selected`: `IsSelected`; better, the `SelectedItem` of the parent

## `win-selector-bar`: `SelectorBar`

- `selected-index`: `SelectedItem`; there is no index
- its content: `Items`

## `win-selector-bar-item`: `SelectorBarItem`

- `selected`: `IsSelected`; better, the `SelectedItem` of the parent
- its content: `Text`

## `win-settings-card`: `SettingsCard`

- `icon`: `HeaderIcon`
- `click-enabled`: `IsClickEnabled`
- `no-action-icon`: `IsActionIconVisible`, inverted
- `action-icon-tooltip`: `ActionIconToolTip`
- event `invoked`: `Click`
- slot `icon`: `HeaderIcon`

## `win-settings-expander`: `SettingsExpander`

- `icon`: `HeaderIcon`
- `expanded`: `IsExpanded`
- event `expanding`: `Expanded`
- slot `icon`: `HeaderIcon`

## `win-slider`: `Slider`

- `min`: `Minimum`
- `max`: `Maximum`
- `step`: `StepFrequency`
- event `change`: `ValueChanged`, which also comes while dragging

## `win-split-button`: `SplitButton`

- `openFlyout()`: `Flyout.ShowAt(button)`
- `closeFlyout()`: `Flyout.Hide()`

## `win-tab-view`: `TabView`

- `close-button-overlay-mode`: `CloseButtonOverlayMode`: `pointer-over` is `OnPointerOver`
- `no-add-tab-button`: `IsAddTabButtonVisible`, inverted
- `no-reorder`: `CanReorderTabs`, inverted
- event `tabreorder`: `TabDragCompleted`, or a change of the `TabItemsSource`
- event `addtabbuttonclick`: `AddTabButtonClick`
- its content: `TabItems`

## `win-tab-view-item`: `TabViewItem`

- `icon`: `IconSource`
- `icon-src`: `IconSource` with an `ImageIconSource`
- `header-slot`: `Header`
- `icon-slot`: `IconSource`
- `no-close`: `IsClosable`, inverted
- `selected`: `IsSelected`; better, the `SelectedItem` of the parent
- `tooltip`: `ToolTipService.ToolTip`
- event `closerequested`: `CloseRequested`

## `win-table-view`: `TableView`

- `selectedItem`: `SelectedItem`, which is read-only in WinUI
- `no-resize`: `CanUserResizeColumns`, inverted
- `no-sort`: `CanUserSortColumns`, inverted
- its content: `Columns`
- slot `empty`: `EmptyTemplate`

## `win-table-view-column`: `TableViewColumn`

- `header`: `Header`
- `binding`: `Binding`
- `no-resize`: `CanResize`, inverted
- `no-sort`: `CanSort`, inverted
- `sort-direction`: `SortDirection`, which is read-only in WinUI

## `win-teaching-tip`: `TeachingTip`

- `open`: `IsOpen`
- `heading`: `Title`
- `placement`: `PreferredPlacement`
- `tail`: `TailVisibility`
- `light-dismiss`: `IsLightDismissEnabled`
- `action-button-text`: `ActionButtonContent`
- `action-button-appearance`: `ActionButtonStyle`
- `close-button-text`: `CloseButtonContent`
- `hero-placement`: `HeroContentPlacement`
- slot `icon`: `IconSource`
- slot `hero`: `HeroContent`

## `win-text-box`: `TextBox`

- `value`: `Text`
- `type`: `InputScope`
- `placeholder`: `PlaceholderText`
- `readonly`: `IsReadOnly`
- event `change`: `TextChanged`, or `LostFocus` for when it is finished

## `win-time-picker`: `TimePicker`

- `value`: `SelectedTime`, a `TimeSpan?`
- event `change`: `SelectedTimeChanged`

## `win-title-bar`: `TitleBar`

- `heading`: `Title`
- `back-button-visible`: `IsBackButtonVisible`
- `back-button-disabled`: `IsBackButtonEnabled="False"`
- `pane-toggle-button-visible`: `IsPaneToggleButtonVisible`
- its content: `Content`
- slot `icon`: `IconSource`

## `win-toggle-button`: `ToggleButton`

- `checked`: `IsChecked`, a `bool?`
- `indeterminate`: `IsChecked = null`, with `IsThreeState`
- `three-state`: `IsThreeState`
- event `change`: `Checked` and `Unchecked`, or `Click`
- slot `icon`: a `FontIcon` in the `Content`

## `win-toggle-split-button`: `ToggleSplitButton`

- `checked`: `IsChecked`
- `openFlyout()`: `Flyout.ShowAt(button)`
- `closeFlyout()`: `Flyout.Hide()`
- event `change`: `IsCheckedChanged`

## `win-toggle-switch`: `ToggleSwitch`

- `checked`: `IsOn`
- event `change`: `Toggled`
- slot `on`: `OnContent`
- slot `off`: `OffContent`

## `win-tooltip`: `ToolTip`

- `for`: `ToolTipService.ToolTip` on the element it is about
- `placement`: `ToolTipService.Placement`

## `win-tree-view`: `TreeView`

- `deselectAll()`: `SelectedItems.Clear()`, or `SelectedItem = null`
- its content: `RootNodes`, or `ItemsSource`

## `win-tree-view-item`: `TreeViewItem`

- `expanded`: `IsExpanded`
- `selected`: `IsSelected`; better, the `SelectedItem` of the parent
- `parentItem`: `TreeViewNode.Parent`
- its content: `TreeViewNode.Content` and `TreeViewNode.Children`
