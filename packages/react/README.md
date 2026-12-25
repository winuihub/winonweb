# @winonweb/react

**WinUI 3 controls for React.** Buttons, dialogs, navigation, pickers and more that look and behave like the
ones in Windows 11 apps. For React 18 and later, with TypeScript types.

[![A settings page made with WinOnWeb](https://raw.githubusercontent.com/winuihub/winonweb/main/docs/images/winonweb-light.png)](https://winuihub.com/winonweb/)

**[Try every control in the gallery](https://winuihub.com/winonweb/)**, with code to copy and the API.

> **Beta.** Names may still change before 0.1.0. [Report a problem](https://github.com/winuihub/winonweb/issues)

## Install

```sh
npm install @winonweb/react @winonweb/tokens
```

```jsx
import { useState } from 'react';
import '@winonweb/tokens/index.css'; // once, in the app
import { Button, TextBox } from '@winonweb/react';

export function Form() {
  const [name, setName] = useState('');
  return (
    <>
      <TextBox header="Name" value={name} onInput={(e) => setName(e.currentTarget.value)} />
      <Button appearance="accent" disabled={!name} onClick={() => alert(name)}>Save</Button>
    </>
  );
}
```

That is all the setup there is: no provider, and no theme to pass. A build includes only the controls that you
import.

**Next.js:** import the tokens in `app/layout.tsx`. A component with a handler such as `onClick` needs
`'use client'`, as always.

## Controls

- **Basic input:** `Button`, `CheckBox`, `ComboBox`, `DropDownButton`, `HyperlinkButton`, `RadioButton` and
  `RadioButtons`, `RatingControl`, `Slider`, `SplitButton`, `ToggleButton`, `ToggleSplitButton`, `ToggleSwitch`
- **Text:** `AutoSuggestBox`, `NumberBox`, `PasswordBox`, `TextBox`
- **Date and time:** `CalendarDatePicker`, `CalendarView`, `DatePicker`, `TimePicker`
- **Navigation:** `BreadcrumbBar`, `NavigationView`, `SelectorBar`, `TabView`
- **Dialogs and flyouts:** `ContentDialog`, `Flyout`, `TeachingTip`
- **Menus and toolbars:** `CommandBar`, `MenuBar`, `MenuFlyout`
- **Collections:** `GridView`, `ListView`, `TableView`, `TreeView`
- **Layout:** `Expander`, `TitleBar`
- **Status and info:** `InfoBadge`, `InfoBar`, `ProgressBar`, `ProgressRing`, `ToolTip`
- **Windows Community Toolkit:** `ContentSizer`, `GridSplitter`, `PropertySizer`, `Segmented`, `SettingsCard`,
  `SettingsExpander`

## Using them

**Events** are `on` and the event's name: `onChange`, `onSelectionChanged`, `onClosed`. `event.currentTarget` is
the control, so read its value there. `event.detail` has anything more.

**State.** A control changes by itself when it is used. To keep your state the same, handle the event that says
so and set it, as the text box above does. A value that your handler ignores stays in the control until you set
another.

**A dialog** opens with a property, or with its method, which waits for the answer:

```jsx
import { useRef } from 'react';
import { Button, ContentDialog } from '@winonweb/react';

export function DeleteButton() {
  const dialog = useRef(null);
  const ask = async () => {
    const answer = await dialog.current.show();
    if (answer === 'primary') console.log('deleted');
  };
  return (
    <>
      <Button onClick={ask}>Delete</Button>
      <ContentDialog ref={dialog} heading="Delete this file?" primaryButtonText="Delete" closeButtonText="Cancel">
        You cannot undo this.
      </ContentDialog>
    </>
  );
}
```

`ref` is always the element itself, with its properties and methods.

**Slots** are children with a `slot`: `<Button><MyIcon slot="icon" />Save</Button>`. `MyIcon` has to pass `slot`
on to its element.

**Theme.** It follows the system. `<html data-win-theme="dark">` sets it, and high contrast works by itself. For
your own accent color: `import { applyAccent } from '@winonweb/tokens/accent'`, then `applyAccent('#e81123')`.
`@winonweb/tokens/theme` [remembers light or dark](https://www.npmjs.com/package/@winonweb/tokens#let-people-choose)
for the next visit, and CSS with WinUI's names, such as `--win-button-background-pointer-over`,
[restyles a control](https://winuihub.com/winonweb/#/restyling).

**Icons.** `<AppBarButton icon={'\uE74E'} label="Save" />` takes a character of WinUI's icon font.
[Which ones work outside Windows](https://github.com/winuihub/winonweb/blob/main/packages/components/README.md#icons)

**Server rendering.** Pages can be rendered on a server. The controls get their looks in the browser.

## With a coding agent

Coding agents guess at names that they have not learned yet. The package has guides for them, for exactly this version:
setup, the shell of an app, forms, lists, styling, testing, and each control. Put this in your `AGENTS.md` or `CLAUDE.md`:

```md
Before using WinOnWeb controls, read node_modules/@winonweb/react/guides/README.md.
```

Or install the [plugin `winonweb`](https://github.com/winuihub/winonweb#with-a-coding-agent), for Claude Code, Copilot and Codex.

## More

- [Changelog](https://github.com/winuihub/winonweb/blob/main/CHANGELOG.md) and
  [what comes next](https://github.com/winuihub/winonweb/blob/main/todo.md)
- [How close it is to WinUI](https://github.com/winuihub/winonweb/blob/main/docs/fidelity.md)
- For [Vue](https://www.npmjs.com/package/@winonweb/vue), or for
  [Angular, Svelte and plain HTML](https://www.npmjs.com/package/@winonweb/components)

MIT license. Not affiliated with Microsoft.
