# WinOnWeb

**WinUI 3 controls for the web.** Buttons, dialogs, navigation, pickers and more that look and behave like the
ones in Windows 11 apps, for React, Vue, Angular or plain HTML.

<a href="https://winuihub.com/winonweb/">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/winonweb-dark.png" />
    <img src="docs/images/winonweb-light.png" alt="A settings page made with WinOnWeb: a navigation pane, setting cards, a calendar, a time picker and buttons, as in a Windows 11 app" />
  </picture>
</a>

**[Try every control in the gallery](https://winuihub.com/winonweb/)** &nbsp;&middot;&nbsp; [Install](#install) &nbsp;&middot;&nbsp; [Controls](#controls) &nbsp;&middot;&nbsp; [Changelog](CHANGELOG.md)

> **Beta.** All 47 controls work, and names may still change before 0.1.0.
> Something missing or wrong? [Tell us](https://github.com/winuihub/winonweb/issues).

## Is it for you?

- **You make a desktop app with web technology**, in Electron, Tauri or WebView2, and it should feel at home on
  Windows.
- **You design WinUI apps** and want to try a screen quickly with web tools, then hand it to a coding agent or a
  developer to build in native WinUI. [How that works](#from-a-web-prototype-to-native-winui)
- **You have a WinUI app** and want its web version, settings page or companion site to match.

For the look of Microsoft 365 on the web, use Microsoft's own [Fluent UI](https://github.com/microsoft/fluentui).
WinOnWeb follows the native Windows controls instead.

## Install

Choose one:

| You use | Install | Guide |
| --- | --- | --- |
| **React** 18 or later, Next.js | `npm install @winonweb/react @winonweb/tokens` | [React](packages/react/README.md) |
| **Vue** 3.4 or later, Nuxt | `npm install @winonweb/vue @winonweb/tokens` | [Vue](packages/vue/README.md) |
| **Angular, Svelte, HTML** and others | `npm install @winonweb/components @winonweb/tokens` | [Web components](packages/components/README.md) |
| **No build** | two tags, [below](#without-a-build) | [CDN](https://cdn.winuihub.com) |
| **Only the colors, type and spacing** | `npm install @winonweb/tokens` | [Tokens](packages/tokens/README.md) |

### React

```jsx
import '@winonweb/tokens/index.css'; // once, in the app
import { Button, InfoBar, ToggleSwitch } from '@winonweb/react';

export function Settings() {
  return (
    <>
      <InfoBar open severity="success" heading="Saved" />
      <ToggleSwitch header="Wi-Fi" onChange={(e) => console.log(e.currentTarget.checked)} />
      <Button appearance="accent" onClick={() => console.log('saved')}>Save</Button>
    </>
  );
}
```

### Vue

```vue
<script setup>
import { ref } from 'vue';
import '@winonweb/tokens/index.css'; // once, in the app
import { Button, ToggleSwitch } from '@winonweb/vue';

const wifi = ref(true);
</script>

<template>
  <ToggleSwitch v-model="wifi" header="Wi-Fi" />
  <Button appearance="accent" :disabled="!wifi">Connect</Button>
</template>
```

### Without a build

```html
<link rel="stylesheet" href="https://cdn.winuihub.com/winonweb/beta/winonweb.css" />
<script type="module" src="https://cdn.winuihub.com/winonweb/beta/winonweb.js"></script>

<win-toggle-switch header="Wi-Fi" checked></win-toggle-switch>
<win-button appearance="accent">Save</win-button>
```

## Controls

Each name opens its page in the gallery, with live examples, code and API.

| For | Controls |
| --- | --- |
| **Basic input** | [Button](https://winuihub.com/winonweb/#/button), [CheckBox](https://winuihub.com/winonweb/#/checkbox), [ComboBox](https://winuihub.com/winonweb/#/combo-box), [DropDownButton](https://winuihub.com/winonweb/#/drop-down-button), [HyperlinkButton](https://winuihub.com/winonweb/#/hyperlink-button), [RadioButton](https://winuihub.com/winonweb/#/radio-button), [RatingControl](https://winuihub.com/winonweb/#/rating-control), [Slider](https://winuihub.com/winonweb/#/slider), [SplitButton](https://winuihub.com/winonweb/#/split-button), [ToggleButton](https://winuihub.com/winonweb/#/toggle-button), [ToggleSplitButton](https://winuihub.com/winonweb/#/toggle-split-button), [ToggleSwitch](https://winuihub.com/winonweb/#/toggle-switch) |
| **Text** | [AutoSuggestBox](https://winuihub.com/winonweb/#/auto-suggest-box), [NumberBox](https://winuihub.com/winonweb/#/number-box), [PasswordBox](https://winuihub.com/winonweb/#/password-box), [TextBox](https://winuihub.com/winonweb/#/text-box) |
| **Date and time** | [CalendarDatePicker](https://winuihub.com/winonweb/#/calendar-date-picker), [CalendarView](https://winuihub.com/winonweb/#/calendar-view), [DatePicker](https://winuihub.com/winonweb/#/date-picker), [TimePicker](https://winuihub.com/winonweb/#/time-picker) |
| **Navigation** | [BreadcrumbBar](https://winuihub.com/winonweb/#/breadcrumb-bar), [NavigationView](https://winuihub.com/winonweb/#/navigation-view), [SelectorBar](https://winuihub.com/winonweb/#/selector-bar), [TabView](https://winuihub.com/winonweb/#/tab-view) |
| **Dialogs and flyouts** | [ContentDialog](https://winuihub.com/winonweb/#/content-dialog), [Flyout](https://winuihub.com/winonweb/#/flyout), [TeachingTip](https://winuihub.com/winonweb/#/teaching-tip) |
| **Menus and toolbars** | [CommandBar](https://winuihub.com/winonweb/#/command-bar), [MenuBar](https://winuihub.com/winonweb/#/menu-bar), [MenuFlyout](https://winuihub.com/winonweb/#/menu-flyout) |
| **Collections** | [GridView](https://winuihub.com/winonweb/#/grid-view), [ListView](https://winuihub.com/winonweb/#/list-view), [TableView](https://winuihub.com/winonweb/#/table-view), [TreeView](https://winuihub.com/winonweb/#/tree-view) |
| **Layout** | [Expander](https://winuihub.com/winonweb/#/expander), [TitleBar](https://winuihub.com/winonweb/#/title-bar) |
| **Status and info** | [InfoBadge](https://winuihub.com/winonweb/#/info-badge), [InfoBar](https://winuihub.com/winonweb/#/info-bar), [ProgressBar](https://winuihub.com/winonweb/#/progress-bar), [ProgressRing](https://winuihub.com/winonweb/#/progress-ring), [ToolTip](https://winuihub.com/winonweb/#/tooltip) |
| **Windows Community Toolkit** | [ContentSizer](https://winuihub.com/winonweb/#/content-sizer), [GridSplitter](https://winuihub.com/winonweb/#/grid-splitter), [PropertySizer](https://winuihub.com/winonweb/#/property-sizer), [Segmented](https://winuihub.com/winonweb/#/segmented), [SettingsCard](https://winuihub.com/winonweb/#/settings-card), [SettingsExpander](https://winuihub.com/winonweb/#/settings-expander) |

Not there yet: ColorPicker, PersonPicture and others, editing in a TableView, and virtualization: a ListView or a
TableView has all its items in the page, so a very long one can get slow. [What comes next](todo.md)

## What you get

- **Light, dark and high contrast.** They follow the system, or `<html data-win-theme="dark">`.
- **Any accent color**, with one function: [`applyAccent('#e81123')`](packages/tokens/README.md#accent-color).
- **WinUI's design for your own parts of an app**: its [colors](https://winuihub.com/winonweb/#/color),
  [border brushes](https://winuihub.com/winonweb/#/borders), type, materials and shadows, found by their XAML names.
- **Restyling with WinUI's names**: `ButtonBackgroundPointerOver` is `--win-button-background-pointer-over`.
  [Every control has its names](https://winuihub.com/winonweb/#/restyling)
- **WinUI's motion**: [pages](https://winuihub.com/winonweb/#/motion) that slide in when you navigate, and lists whose items
  move when one is added or removed.
- **WinUI's keyboard behavior**: arrow keys, Home and End, Escape, and focus that goes back to where it was.
- **Real form fields.** Input controls take part in `<form>`, validation and reset.
- **Small builds.** Only what you import: Button is 9 kB gzipped, ten common controls 43 kB, all of them 165 kB.
- **TypeScript types** for every property and event.
- **Guides for coding agents** in the packages, and [a plugin](#with-a-coding-agent) that uses them.
- **Server rendering** in Next.js, Nuxt and Angular.
- **Icons on every system**: WinUI's own on Windows, and Microsoft's Fluent UI System Icons elsewhere.

## If you know WinUI

The controls have XAML's names. Properties mostly do too, with a small first letter. Where the web needs another
name, the API in the gallery usually says which one is WinUI's.

| XAML | React |
| --- | --- |
| `<Button Style="{StaticResource AccentButtonStyle}" Content="Save" />` | `<Button appearance="accent">Save</Button>` |
| `<ToggleSwitch Header="Wi-Fi" IsOn="True" />` | `<ToggleSwitch header="Wi-Fi" checked />` |
| `<InfoBar Title="Saved" IsOpen="True" />` | `<InfoBar heading="Saved" open />` |
| `<ListView SelectionChanged="..." />` | `<ListView onSelectionChanged={...} />` |

The same in HTML is `<win-button>`, `<win-toggle-switch>`, `<win-info-bar>` and `<win-list-view>`.

**How close is it?** Colors and sizes come from WinUI's own resources, and each control was compared with the
real one pixel by pixel. What is left is mostly how browsers smooth text. [What was compared, and what
differs](docs/fidelity.md)

## With a coding agent

WinOnWeb is newer than what most models have learned, so they guess at names. Two plugins put that right:

| Plugin | Skills |
| --- | --- |
| `winonweb` | `build-app`: a real web app with React, Vue, Angular, Svelte or plain HTML |
| `winui-prototype` | `prototype`: an idea as a clickable page. `build-native`: that page as a WinUI 3 app |

| Agent | Install |
| --- | --- |
| Claude Code | `claude plugin marketplace add winuihub/winonweb`<br>`claude plugin install winonweb@winonweb` |
| GitHub Copilot CLI | `copilot plugin marketplace add winuihub/winonweb`<br>`copilot plugin install winonweb@winonweb` |
| OpenAI Codex | `codex plugin marketplace add winuihub/winonweb`<br>then choose it in Codex's list of plugins |
| Others | copy the folders in [`plugins/winonweb/skills`](plugins/winonweb/skills) to where your agent keeps its skills |

The other plugin is `winui-prototype@winonweb`, or the folders in
[`plugins/winui-prototype/skills`](plugins/winui-prototype/skills).

**Without a plugin**, one line in the project's `AGENTS.md` or `CLAUDE.md` does most of it:

```md
Before using WinOnWeb controls, read node_modules/@winonweb/react/guides/README.md.
```

The guides come with `@winonweb/react`, `@winonweb/vue` and `@winonweb/components`, each in its own language, and always
match the version that is installed.

### From a web prototype to native WinUI

A screen made with these controls is a precise brief: each one stands for the WinUI control of the same name, at
the same size and in the same colors.

With the plugin `winui-prototype`, say, for example, "Prototype a subscription tracker for Windows", and later "Now build it in WinUI".

**Without the plugin**, give the agent or developer:

1. **The prototype's code**, and a screenshot in light and dark.
2. **`node_modules/@winonweb/components/custom-elements.json`**. It describes every property and event, with
   WinUI's name for most of those that differ.
3. **What to do with the rest.** For example: "Build this in WinUI 3. Use the control of the same name for each one,
   theme resources for the `--win-*` colors, and Grid and StackPanel for the CSS layout."

It is a brief, not a converter: layout, data binding and app code are written anew in WinUI.

## Browsers and testing

Current Chrome, Edge, Firefox and Safari. Every change is tested in Chromium, Firefox and WebKit, and checked for
accessibility with axe in light, dark and high contrast.

Not tried yet: a real screen reader, and a real Mac, iPhone or Android phone. If you do, please
[say how it went](https://github.com/winuihub/winonweb/issues).

## Help and contributing

- **A question or a bug**: [open an issue](https://github.com/winuihub/winonweb/issues)
- **Working on the code**: [CONTRIBUTING.md](CONTRIBUTING.md)
- **What each control does**: [docs/controls.md](docs/controls.md)

## Credits and license

[MIT](LICENSE). WinOnWeb is not affiliated with Microsoft. WinUI, Windows and Fluent are Microsoft's names, used
here to say what the controls are compared with.

Values come from [WinUI](https://github.com/microsoft/microsoft-ui-xaml) (MIT). Segmented, SettingsCard and
SettingsExpander follow the [Windows Community Toolkit](https://github.com/CommunityToolkit/Windows) (MIT, .NET
Foundation and Contributors). Icons outside Windows have the shapes of
[Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons) (MIT). Microsoft's fonts are not
included. All notices: [tokens](packages/tokens/THIRD-PARTY-NOTICES.md),
[components](packages/components/THIRD-PARTY-NOTICES.md).
