# Check with a screen reader

`npm run check:a11y` finds missing names, wrong roles and faint text. It cannot hear. This list is for a
person with Narrator, and takes about an hour. Nobody has done it yet: write the date and the result under
[Results](#results).

## Before you start

1. Run `npm run dev -w @winonweb/gallery` and open the address it prints in Edge, Narrator's best browser.
2. Start Narrator with `Windows`+`Ctrl`+`Enter`. The same keys stop it.
3. Leave Narrator's settings as they are, so that you hear what most people hear.

| Keys | What they do |
| --- | --- |
| `Tab`, `Shift`+`Tab` | To the next or previous control |
| `Caps Lock`+`Space` | Scan mode on or off. Off, the keys go to the control. Narrator switches it by itself in most cases |
| `Down`, `Up` in scan mode | Reads what comes next or before, controls or not |
| `Caps Lock`+`Tab` | Says the current control again |
| `Ctrl` | Silence |

For each line: do it without looking at the screen, and note it where you hear something else or nothing.
The words vary. What counts is the name, what kind of thing it is, and its state.

## The harder controls

Start with these. They have the most of their own behavior.

| Page | Do | You should hear |
| --- | --- | --- |
| ComboBox | `Tab` to it | Its header, "combo box", the chosen item, "collapsed" |
| | `Alt`+`Down`, then `Down` a few times | "Expanded", then each item, with its place such as "3 of 5" |
| | `Enter`, then open it again and press `Escape` | The new choice. After `Escape`, the old one is still chosen |
| | Type the first letter of an item while it is closed | The item that it moves to |
| ComboBox, editable example | `Tab` to it | Its header, "combo box" or "editable", the chosen size, its text selected |
| | Type "2", then `Down` | "20" completed, then "Expanded" and the next item, "24" |
| | Type "abc", then `Enter` | The size stays: the example takes only numbers |
| DatePicker | `Tab` to it, then `Enter` | Its header and the date, "button", "collapsed". Then a dialog, and the month with its value |
| | `Down`, `Right`, then `Enter` | Each new month, then the day column. After `Enter`, the button with the new date |
| | Open it, change a column, press `Escape` | The button with the old date |
| TimePicker | Open it, then `Right` to the last column | Hour, minute, then AM or PM with its value |
| AutoSuggestBox | Type "short" | That there are suggestions |
| | `Down` a few times, then `Enter` | Each suggestion, then the text that is now in the box |
| | Type "zzz" | Nothing that says there are suggestions |
| NavigationView | `Tab` into the pane | The menu button with "expanded" or "collapsed", then the items, and which one is the current page |
| | Press the menu button, then press it again | "Expanded" and "collapsed" |
| | Second example: `Enter` on Account, then `Escape` | "Expanded", then Mail. After `Escape`, Account again |
| | Make the window narrow and open the pane | You cannot get behind the open pane with `Tab` or in scan mode |
| TabView | `Tab` to the tabs, then `Right` | The tab, "selected" or not, and its place such as "2 of 3" |
| | `Right` until the close button | "Close" with the name of the tab |
| | `Enter` on the close button, then on the add button | That a tab closed, and where you are now |
| | `Tab` after the tabs | The content of the chosen tab |

| TableView | `Tab` to it, then `Right` | "Table" or "grid" with its name, then each header, and how it is sorted |
| | `Enter` on a header | "Sorted by Name ascending", and once more "descending" |
| | `Alt`+`Right` on a header | The new width of the column |
| | `Down` through the rows | Each row with what is in it, its place and "selected" |
| | Second example: `Right` in a row, then `Left` | The button in the row, then the row again |
| TreeView | `Tab` to it, then `Down` | "Tree" with its name, then the item with its level, its place, and "expanded" or "collapsed" |
| | `Right` and `Left` on Personal | "Expanded", its first item, then Personal again and "collapsed" |
| | The same with several items, `Space` on Work | "Checked", and "partially checked" on a parent of which only some are |

## Menus, flyouts and dialogs

| Page | Do | You should hear |
| --- | --- | --- |
| MenuBar | `Tab` to it, then `Right` | "Menu bar", File, that it has a menu, then Edit |
| | `Down`, then `Right`, then `Escape` | The first command, the first command of the next menu, then its name in the bar |
| TitleBar | `Tab` through it | A banner with the app's name, "Back" and "Toggle navigation" |
| DropDownButton | `Tab` to it, then `Enter` | "Button", "collapsed", that it has a menu. Then the menu and its first item |
| | `Down`, then `Escape` | The next item. Then the button again |
| SplitButton | `Tab` to it, then `F4` | "Button", "collapsed", then the menu. `Enter` on the button does its own action and opens nothing |
| ToggleSplitButton | `Space`, then `F4` | "On" or "off". Then the menu, and which item is chosen |
| MenuFlyout | `Down` to the item with a submenu, then `Right` and `Left` | "Expanded", the first item inside, then the item again |
| Flyout | Open it | A dialog with the button's name, then what is in it |
| ContentDialog | Open it | Its title, its text, and the button that has the focus |
| | `Tab` around, then `Escape` | Nothing from the page behind it. Then the button that opened it |
| TeachingTip | Open it | Its title and text, without moving to it |

## Lists and choices

| Page | Do | You should hear |
| --- | --- | --- |
| ListView | `Down` through it, in each selection mode | The item, its place, and "selected" or not |
| | The example with groups | The group's name when you enter it |
| GridView | `Right` and `Down` | The item, its place, and "selected" or not |
| RadioButton | `Down` through a group | The group's name once, then each choice with its place. It is chosen as you move |
| SelectorBar, Segmented | `Right` | The item and that it is selected |
| BreadcrumbBar | `Tab` to it, then `Right` | Each step, and "current page" on the last one |
| | The button with three dots | "More", then a menu with the hidden steps |
| CommandBar | `Tab` to it, then `Right` | A toolbar, each command by its label, and "pressed" or not on a toggle |
| | `Down` on the button with three dots | "More options", collapsed then expanded, and a menu of its commands, with "checked" on a toggle |
| Expander, SettingsExpander | `Space` | "Expanded" and "collapsed". `Tab` goes into the content only while it is expanded |

## Values and messages

| Page | Do | You should hear |
| --- | --- | --- |
| CalendarView | `Tab` to the days, then `Right` | The grid's month, then each day in full: "Wednesday, December 9, 2026", "selected" where it is, and which one is today |
| | `Page Down`, then `Ctrl+Up` | The day in the next month, then the month in the year view |
| CalendarDatePicker | `Tab` to it, then `Enter` | Its header and the date, "button", "collapsed". Then a dialog, and the date in the calendar |
| | `Right`, then `Enter` | The next day. After `Enter`, the button with the new date |
| RatingControl | `Tab` to it, then `Right` and `Home` | "Slider", "Rating Unset" or "Community Rating, 3.5 of 5", then "Rating, 1 of 5", then unset again |
| CheckBox | `Space`, also on the one with three states | "Checked", "unchecked", and the third state |
| ToggleSwitch | `Space` | Its header, and "on" or "off" |
| Slider | `Right`, `Page Up` | Its header, then each new value once, not every step in between |
| GridSplitter, ContentSizer, PropertySizer | `Right` | "Resize", "separator" and the new value |
| TextBox | `Tab` to it | Its header, then its description. "Required" where it is |
| NumberBox | `Up` | The new number. After a number that is too high, the one it was changed to |
| PasswordBox | Type, then show the password | No letters while it is hidden |
| Tooltip | `Tab` to the button | The button, then the text of its tooltip |
| InfoBar | Open it | Its kind, title and message, without moving to it |
| InfoBadge | Read the item it is on | The number with what it counts, or nothing where it only decorates |
| ProgressBar, ProgressRing | Read them in scan mode | Their name and the percentage, or that it is busy |

## Then, if there is time

- The gallery itself, only with the keyboard: search for a control, open its page, change an option and
  copy the code.
- NVDA with Firefox, for the first table. It is free, and many people use it.
- VoiceOver with Safari on a Mac or an iPhone. Nothing here has been tried there.

## Results

None yet. For each: the date, Windows and browser version, and what was wrong.
