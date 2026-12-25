import { attrs } from '../code.js';
import type { Category, Control } from '../types.js';

/** Dialogs, flyouts, menus, status and layout. */

const contentDialog: Control = {
  id: 'content-dialog',
  name: 'ContentDialog',
  glyph: 0xe8bd,
  summary: 'Asks or tells something before anything else can happen.',
  about: 'Use a dialog when people have to answer before they go on. It holds focus until it closes. For anything less urgent, use a Flyout or an InfoBar.',
  tags: ['win-content-dialog'],
  keywords: 'modal popup alert confirm message',
  examples: [
    {
      title: 'A dialog with content',
      options: [
        {
          name: 'default',
          label: 'Default button',
          type: 'choice',
          value: 'primary',
          choices: [['none', 'None'], ['primary', 'Primary'], ['secondary', 'Secondary'], ['close', 'Close']],
        },
        { name: 'secondary', label: 'Secondary button', type: 'boolean', value: true },
      ],
      html: (v) => `
        <win-button>Show dialog</win-button>
        <output></output>
        <win-content-dialog heading="Save your work?" primary-button-text="Save"${attrs({
          'secondary-button-text': v.secondary && "Don't save",
        })} close-button-text="Cancel"${attrs({ 'default-button': v.default })}>
          <p>Your changes are lost if you do not save them.</p>
          <win-checkbox>Save a copy in the cloud</win-checkbox>
        </win-content-dialog>
      `,
      css: `
        p {
          margin: 0 0 8px;
        }
      `,
      js: `
        const dialog = document.querySelector('win-content-dialog');
        document.querySelector('win-button').addEventListener('click', async () => {
          const result = await dialog.show();
          document.querySelector('output').textContent = \`Result: \${result}\`;
        });
      `,
    },
  ],
};

const flyout: Control = {
  id: 'flyout',
  name: 'Flyout',
  glyph: 0xe90a,
  summary: 'Shows something beside the button that opened it.',
  about: 'Use a flyout for a quick confirmation or a few fields. A press anywhere else closes it.',
  tags: ['win-flyout'],
  keywords: 'popup popover light dismiss',
  examples: [
    {
      title: 'A button with a flyout',
      html: `
        <win-button id="empty-cart">Empty cart</win-button>
        <win-flyout anchor="empty-cart">
          <p>All items will be removed. Do you want to continue?</p>
          <win-button class="confirm">Yes, empty my cart</win-button>
        </win-flyout>
      `,
      css: `
        p {
          margin: 0 0 12px;
        }
      `,
      js: `
        const flyout = document.querySelector('win-flyout');
        document.querySelector('.confirm').addEventListener('click', () => flyout.hide());
      `,
    },
  ],
};

const teachingTip: Control = {
  id: 'teaching-tip',
  name: 'TeachingTip',
  glyph: 0xea80,
  summary: 'Points at a control to explain it.',
  about: 'Use a teaching tip to show something new at the moment it helps. Do not use it for errors or for what people must know.',
  tags: ['win-teaching-tip'],
  keywords: 'onboarding coach mark hint callout',
  examples: [
    {
      title: 'A tip that points at a button',
      html: `
        <win-button id="save-tip">Show tip</win-button>
        <win-teaching-tip anchor="save-tip" heading="Saving is automatic" subtitle="Your changes are kept as you make them.">
        </win-teaching-tip>
      `,
      js: `
        document.querySelector('win-button').addEventListener('click', () => {
          document.querySelector('win-teaching-tip').open = true;
        });
      `,
    },
  ],
};

export const dialogs: Category = {
  id: 'dialogs-and-flyouts',
  name: 'Dialogs and flyouts',
  glyph: 0xe8bd,
  controls: [contentDialog, flyout, teachingTip],
};

const commandBar: Control = {
  id: 'command-bar',
  name: 'CommandBar',
  glyph: 0xe712,
  summary: 'A toolbar: the main commands in view, the others in a "..." menu.',
  about: 'Use a command bar for the commands of a page or of what is selected in it. The main commands are buttons in the bar; the others go in its "..." menu, and so do the main ones that do not fit. Choosing a command closes the bar.',
  tags: ['win-command-bar', 'win-app-bar-button', 'win-app-bar-toggle-button', 'win-app-bar-separator'],
  keywords: 'toolbar app bar commands actions overflow more',
  examples: [
    {
      title: 'Commands in a bar, more in a menu',
      options: [
        {
          name: 'labels',
          label: 'Default label position',
          type: 'choice',
          value: 'bottom',
          choices: [['bottom', 'Bottom'], ['right', 'Right'], ['collapsed', 'Collapsed']],
        },
        {
          name: 'mode',
          label: 'Closed display mode',
          type: 'choice',
          value: 'compact',
          choices: [['compact', 'Compact'], ['minimal', 'Minimal'], ['hidden', 'Hidden']],
        },
        { name: 'sticky', label: 'Sticky', type: 'boolean', value: false },
      ],
      html: (v) => `
        <win-command-bar aria-label="Document"${attrs({
          'default-label-position': v.labels === 'bottom' ? undefined : v.labels,
          'closed-display-mode': v.mode === 'compact' ? undefined : v.mode,
          sticky: v.sticky,
        })}>
          <win-app-bar-button icon="&#xE710;" label="Add" accelerator="Ctrl+N"></win-app-bar-button>
          <win-app-bar-button icon="&#xE70F;" label="Edit" accelerator="Ctrl+E"></win-app-bar-button>
          <win-app-bar-button icon="&#xE72D;" label="Share"></win-app-bar-button>
          <win-app-bar-separator></win-app-bar-separator>
          <win-app-bar-toggle-button icon="&#xE8DD;" label="Bold"></win-app-bar-toggle-button>
          <win-app-bar-button slot="secondary" icon="&#xE713;" label="Settings" accelerator="Ctrl+I"></win-app-bar-button>
          <win-app-bar-button slot="secondary" icon="&#xE74D;" label="Delete" accelerator="Del"></win-app-bar-button>
          <win-app-bar-separator slot="secondary"></win-app-bar-separator>
          <win-app-bar-toggle-button slot="secondary" label="Show hidden files" checked></win-app-bar-toggle-button>
        </win-command-bar>
        <output>Choose a command.</output>
      `,
      js: `
        const bar = document.querySelector('win-command-bar');
        const said = document.querySelector('output');
        bar.addEventListener('click', (e) => {
          if (e.target === bar) return;
          const checked = 'checked' in e.target ? (e.target.checked ? ' (on)' : ' (off)') : '';
          said.textContent = e.target.label + checked;
        });
      `,
    },
    {
      title: 'Commands that move into the menu when there is no room',
      options: [
        { name: 'width', label: 'Width', type: 'number', value: 420, min: 60, max: 640, step: 20 },
        { name: 'dynamic', label: 'Dynamic overflow', type: 'boolean', value: true },
      ],
      html: (v) => `
        <div class="frame" style="width: ${v.width}px">
          <win-command-bar aria-label="Clipboard"${attrs({ 'no-dynamic-overflow': !v.dynamic })}>
            <win-app-bar-button icon="&#xE8C6;" label="Cut"></win-app-bar-button>
            <win-app-bar-button icon="&#xE8C8;" label="Copy"></win-app-bar-button>
            <win-app-bar-button icon="&#xE77F;" label="Paste"></win-app-bar-button>
            <win-app-bar-separator></win-app-bar-separator>
            <win-app-bar-button icon="&#xE72D;" label="Share" dynamic-overflow-order="1"></win-app-bar-button>
            <win-app-bar-button icon="&#xE74E;" label="Save"></win-app-bar-button>
            <win-app-bar-button slot="secondary" icon="&#xE713;" label="Settings"></win-app-bar-button>
          </win-command-bar>
        </div>
      `,
      css: `
        .frame {
          box-sizing: border-box;
          min-width: 60px;
          max-width: 100%;
          border-inline-end: 1px dashed var(--win-control-strong-stroke-color-default);
          resize: horizontal;
          overflow: hidden;
        }
      `,
    },
    {
      title: 'Toggle buttons',
      html: `
        <win-command-bar aria-label="Format" default-label-position="right">
          <win-app-bar-toggle-button icon="&#xE8DD;" label="Bold" checked></win-app-bar-toggle-button>
          <win-app-bar-toggle-button icon="&#xE8DB;" label="Italic"></win-app-bar-toggle-button>
          <win-app-bar-toggle-button icon="&#xE8DC;" label="Underline"></win-app-bar-toggle-button>
        </win-command-bar>
        <p class="text">The quick brown fox jumps over the lazy dog.</p>
      `,
      css: `
        .text {
          margin: 0;
          font-weight: 600;
        }
      `,
      js: `
        const sample = document.querySelector('.text');
        const styles = {
          Bold: (on) => (sample.style.fontWeight = on ? '600' : ''),
          Italic: (on) => (sample.style.fontStyle = on ? 'italic' : ''),
          Underline: (on) => (sample.style.textDecoration = on ? 'underline' : ''),
        };
        for (const toggle of document.querySelectorAll('win-app-bar-toggle-button')) {
          toggle.addEventListener('change', () => styles[toggle.label](toggle.checked));
        }
      `,
    },
    {
      title: 'Content at the start, and a minimal bar',
      html: `
        <win-command-bar aria-label="Player">
          <span slot="content" class="playing">Now playing: Track 3</span>
          <win-app-bar-button icon="&#xE768;" label="Play"></win-app-bar-button>
          <win-app-bar-button icon="&#xE769;" label="Pause"></win-app-bar-button>
        </win-command-bar>
        <win-command-bar aria-label="More" closed-display-mode="minimal">
          <win-app-bar-button icon="&#xE72C;" label="Refresh"></win-app-bar-button>
          <win-app-bar-button slot="secondary" label="About"></win-app-bar-button>
        </win-command-bar>
      `,
      css: `
        .playing {
          display: block;
          margin: 14px 12px;
        }
      `,
    },
  ],
};

const menuBar: Control = {
  id: 'menu-bar',
  name: 'MenuBar',
  isNew: true,
  glyph: 0xe8fd,
  summary: 'The menus of an app in a row: File, Edit, Help.',
  about: 'Use a menu bar when an app has more commands than fit in a command bar, such as an editor. Put it at the top of the window. While one menu is open, the pointer or the Left and Right arrow keys open the others.',
  tags: ['win-menu-bar', 'win-menu-bar-item'],
  keywords: 'menubar application file edit view help commands',
  examples: [
    {
      title: 'A simple menu bar',
      options: [{ name: 'disabled', label: 'Disabled', type: 'boolean', value: false }],
      html: (v) => `
        <win-menu-bar aria-label="Notes"${attrs({ disabled: v.disabled })}>
          <win-menu-bar-item text="File">
            <win-menu-flyout-item value="new">New</win-menu-flyout-item>
            <win-menu-flyout-item value="open">Open...</win-menu-flyout-item>
            <win-menu-flyout-item value="save">Save</win-menu-flyout-item>
            <win-menu-flyout-item value="exit">Exit</win-menu-flyout-item>
          </win-menu-bar-item>
          <win-menu-bar-item text="Edit">
            <win-menu-flyout-item value="undo">Undo</win-menu-flyout-item>
            <win-menu-flyout-item value="cut">Cut</win-menu-flyout-item>
            <win-menu-flyout-item value="copy">Copy</win-menu-flyout-item>
            <win-menu-flyout-item value="paste">Paste</win-menu-flyout-item>
          </win-menu-bar-item>
          <win-menu-bar-item text="Help">
            <win-menu-flyout-item value="about">About</win-menu-flyout-item>
          </win-menu-bar-item>
        </win-menu-bar>
        <output>Choose a command.</output>
      `,
      js: `
        const said = document.querySelector('output');
        document.querySelector('win-menu-bar').addEventListener('click', (e) => {
          if (e.target.localName === 'win-menu-flyout-item') said.textContent = 'You chose ' + e.target.value;
        });
      `,
    },
    {
      title: 'Shortcuts, submenus and choices',
      html: `
        <win-menu-bar aria-label="Editor">
          <win-menu-bar-item text="File">
            <win-menu-flyout-sub-item text="New">
              <win-menu-flyout-item>Plain text</win-menu-flyout-item>
              <win-menu-flyout-item>Rich text</win-menu-flyout-item>
              <win-menu-flyout-item>Other formats...</win-menu-flyout-item>
            </win-menu-flyout-sub-item>
            <win-menu-flyout-item icon="&#xE8E5;" accelerator="Ctrl+O">Open...</win-menu-flyout-item>
            <win-menu-flyout-item icon="&#xE74E;" accelerator="Ctrl+S">Save</win-menu-flyout-item>
            <win-menu-flyout-separator></win-menu-flyout-separator>
            <win-menu-flyout-item>Exit</win-menu-flyout-item>
          </win-menu-bar-item>
          <win-menu-bar-item text="View">
            <win-menu-flyout-item type="toggle" checked>Status bar</win-menu-flyout-item>
            <win-menu-flyout-separator></win-menu-flyout-separator>
            <win-menu-flyout-item type="radio" group="orientation">Landscape</win-menu-flyout-item>
            <win-menu-flyout-item type="radio" group="orientation" checked>Portrait</win-menu-flyout-item>
            <win-menu-flyout-separator></win-menu-flyout-separator>
            <win-menu-flyout-item type="radio" group="size">Small icons</win-menu-flyout-item>
            <win-menu-flyout-item type="radio" group="size" checked>Medium icons</win-menu-flyout-item>
            <win-menu-flyout-item type="radio" group="size">Large icons</win-menu-flyout-item>
          </win-menu-bar-item>
          <win-menu-bar-item text="Tools" disabled>
            <win-menu-flyout-item>Options</win-menu-flyout-item>
          </win-menu-bar-item>
        </win-menu-bar>
      `,
    },
  ],
};

export const menus: Category = {
  id: 'menus',
  name: 'Menus and toolbars',
  glyph: 0xe712,
  controls: [
    commandBar,
    menuBar,
    {
      id: 'menu-flyout',
      name: 'MenuFlyout',
      glyph: 0xe8fd,
      summary: 'A menu of commands, from a button or a right-click.',
      about: 'Use a menu for commands that do not need to be in view all the time. Items can also be switches, or one of a group.',
      tags: ['win-menu-flyout', 'win-menu-flyout-item', 'win-menu-flyout-sub-item', 'win-menu-flyout-separator'],
      keywords: 'context menu submenu commands',
      examples: [
        {
          title: 'A menu with switches and a submenu',
          html: `
            <win-button id="options-menu">Options</win-button>
            <win-menu-flyout anchor="options-menu" label="Options" placement="bottom-start">
              <win-menu-flyout-item icon="&#xE72C;" accelerator="Ctrl+R">Reset</win-menu-flyout-item>
              <win-menu-flyout-separator></win-menu-flyout-separator>
              <win-menu-flyout-item type="toggle" checked>Repeat</win-menu-flyout-item>
              <win-menu-flyout-item type="toggle">Shuffle</win-menu-flyout-item>
              <win-menu-flyout-separator></win-menu-flyout-separator>
              <win-menu-flyout-sub-item text="Send to">
                <win-menu-flyout-item>Bluetooth</win-menu-flyout-item>
                <win-menu-flyout-item>Desktop</win-menu-flyout-item>
              </win-menu-flyout-sub-item>
            </win-menu-flyout>
          `,
        },
      ],
    },
  ],
};

export const layout: Category = {
  id: 'layout',
  name: 'Layout',
  glyph: 0xe8a1,
  controls: [
    {
      id: 'expander',
      name: 'Expander',
      glyph: 0xe8c4,
      summary: 'Shows or hides more under a header.',
      about: 'Use an expander for details that most people do not need. The code under every example here is in one.',
      tags: ['win-expander'],
      keywords: 'accordion collapse disclosure details',
      examples: [
        {
          title: 'An expander with text',
          options: [
            { name: 'direction', label: 'Expand direction', type: 'choice', value: 'down', choices: [['down', 'Down'], ['up', 'Up']] },
            { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
          ],
          html: (v) => `
            <win-expander header="Delivery"${attrs({ 'expand-direction': v.direction !== 'down' && v.direction, disabled: v.disabled })} style="width: 320px">
              Orders leave our warehouse within two days.
            </win-expander>
          `,
        },
      ],
    },
    {
      id: 'title-bar',
      name: 'TitleBar',
      glyph: 0xe737,
      isNew: true,
      summary: 'The top row of an app: its name, a search box and more.',
      about: 'Use a title bar at the top of a page that is an app. In an installed web app it can be the real title bar of the window: with "window-controls-overlay" in the "display_override" of its manifest, it keeps clear of the window\u2019s buttons and drags the window.',
      tags: ['win-title-bar'],
      keywords: 'window header app bar caption drag pwa electron window controls overlay back hamburger',
      examples: [
        {
          title: 'A title bar',
          options: [
            { name: 'subtitle', label: 'Subtitle', type: 'boolean', value: true },
            { name: 'back', label: 'Back button', type: 'boolean', value: true },
            { name: 'canGoBack', label: 'There is a page to go back to', type: 'boolean', value: true },
            { name: 'pane', label: 'Pane button', type: 'boolean', value: true },
          ],
          html: (v) => `
            <win-title-bar heading="Notes"${attrs({
              subtitle: v.subtitle && 'Preview',
              'back-button-visible': v.back,
              'back-button-disabled': v.back && !v.canGoBack,
              'pane-toggle-button-visible': v.pane,
            })}>
              <span slot="icon">&#xE8A5;</span>
            </win-title-bar>
            <output>Press a button.</output>
          `,
          css: `
            win-title-bar {
              width: 100%;
            }
          `,
          js: `
            const bar = document.querySelector('win-title-bar');
            const output = document.querySelector('output');
            bar.addEventListener('backrequested', () => (output.textContent = 'Back'));
            bar.addEventListener('panetogglerequested', () => (output.textContent = 'Open or close the pane'));
          `,
        },
        {
          title: 'With a search box and a navigation view',
          html: `
            <div class="app">
              <win-title-bar heading="Mail" pane-toggle-button-visible>
                <span slot="icon">&#xE715;</span>
                <win-auto-suggest-box placeholder="Search mail" aria-label="Search mail"></win-auto-suggest-box>
                <win-button slot="right-header">Sign in</win-button>
              </win-title-bar>
              <win-navigation-view label="Mail" no-pane-toggle no-settings back-button="collapsed" pane-display-mode="left-compact">
                <win-navigation-view-item slot="menu" icon="&#xE715;" selected>Inbox</win-navigation-view-item>
                <win-navigation-view-item slot="menu" icon="&#xE8A5;">Drafts</win-navigation-view-item>
                <p>The title makes way for the search box when there is no room for both.</p>
              </win-navigation-view>
            </div>
          `,
          css: `
            .app {
              display: flex;
              flex-direction: column;
              width: 100%;
              height: 320px;
              border: 1px solid var(--win-control-stroke-color-default);
              border-radius: 8px;
              overflow: hidden;
              background: var(--win-solid-background-fill-color-base);
            }
            win-auto-suggest-box {
              width: 260px;
            }
            win-navigation-view {
              flex: 1;
            }
            p {
              margin: 0;
              padding: 24px;
            }
          `,
          js: `
            const nav = document.querySelector('win-navigation-view');

            document.querySelector('win-title-bar').addEventListener('panetogglerequested', () => {
              nav.paneOpen = !nav.paneOpen;
            });
          `,
        },
      ],
    },
  ],
};

const infoBadge: Control = {
  id: 'info-badge',
  name: 'InfoBadge',
  glyph: 0xec42,
  summary: 'Marks something as new or in need of attention.',
  about: 'Use an info badge on an icon, a button or a menu item, to point at something without stopping people. The menu of this gallery marks new controls with one.',
  tags: ['win-info-badge'],
  keywords: 'notification count dot unread new indicator pip',
  examples: [
    {
      title: 'A dot, a number or an icon',
      options: [
        { name: 'kind', label: 'Shows', type: 'choice', value: 'number', choices: [['dot', 'A dot'], ['number', 'A number'], ['icon', "The severity's icon"]] },
        {
          name: 'severity',
          label: 'Severity',
          type: 'choice',
          value: 'attention',
          choices: [
            ['attention', 'Attention'],
            ['informational', 'Informational'],
            ['success', 'Success'],
            ['caution', 'Caution'],
            ['critical', 'Critical'],
          ],
        },
        { name: 'value', label: 'Value', type: 'number', value: 5, min: 0, max: 9999, step: 1 },
      ],
      html: (v) =>
        `<win-info-badge${attrs({ severity: v.severity, value: v.kind === 'number' ? v.value : undefined, 'severity-icon': v.kind === 'icon' })}></win-info-badge>`,
    },
    {
      title: 'In the corner of a button',
      html: `
        <win-button class="sync" aria-label="Sync, failed">
          <span class="icon">&#xE895;</span>
          <win-info-badge severity="critical" severity-icon></win-info-badge>
        </win-button>
      `,
      css: `
        .sync {
          position: relative;
          width: 120px;
          height: 60px;
        }
        .icon {
          font: 20px/20px var(--win-font-family-icons);
        }
        win-info-badge {
          position: absolute;
          top: 0;
          right: 0;
        }
      `,
    },
    {
      title: 'In a navigation view',
      options: [
        { name: 'mode', label: 'Pane display mode', type: 'choice', value: 'left', choices: [['left', 'Left'], ['left-compact', 'Left compact'], ['top', 'Top']] },
      ],
      html: (v) => `
        <win-navigation-view${attrs({ 'pane-display-mode': v.mode, 'pane-closed': v.mode === 'left-compact' })} back-button="collapsed" open-pane-length="220">
          <win-navigation-view-item slot="menu" icon="&#xE715;" selected>
            Inbox
            <win-info-badge slot="info-badge" value="5"></win-info-badge>
          </win-navigation-view-item>
          <win-navigation-view-item slot="menu" icon="&#xE787;">
            Calendar
            <win-info-badge slot="info-badge" aria-label="Changed"></win-info-badge>
          </win-navigation-view-item>
          <win-navigation-view-item slot="menu" icon="&#xE895;">
            Sync
            <win-info-badge slot="info-badge" severity="critical" severity-icon aria-label="Failed"></win-info-badge>
          </win-navigation-view-item>
        </win-navigation-view>
      `,
      css: `
        win-navigation-view {
          height: 260px;
        }
      `,
    },
  ],
};

const infoBar: Control = {
  id: 'info-bar',
  name: 'InfoBar',
  glyph: 0xe946,
  summary: 'Tells something about the whole app, and stays in view.',
  about: 'Use an info bar for a message that matters now but does not stop people, such as a lost connection. It stays until it is closed or no longer true.',
  tags: ['win-info-bar'],
  keywords: 'notification message banner alert error warning success',
  examples: [
    {
      title: 'A bar with a severity',
      options: [
        {
          name: 'severity',
          label: 'Severity',
          type: 'choice',
          value: 'informational',
          choices: [['informational', 'Informational'], ['success', 'Success'], ['warning', 'Warning'], ['error', 'Error']],
        },
        { name: 'icon', label: 'Icon', type: 'boolean', value: true },
        { name: 'close', label: 'Close button', type: 'boolean', value: true },
        { name: 'action', label: 'Action button', type: 'boolean', value: false },
      ],
      html: (v) => `
        <win-info-bar open${attrs({
          severity: v.severity !== 'informational' && v.severity,
          'no-icon': !v.icon,
          'no-close': !v.close,
        })} heading="Title" message="Something that people should know, or act on.">${v.action ? '\n          <win-button slot="action">Action</win-button>\n        ' : ''}</win-info-bar>
      `,
    },
    {
      title: 'Opening and closing it',
      html: `
        <win-info-bar severity="success" heading="Saved" message="Your changes are in the cloud."></win-info-bar>
        <win-button>Save</win-button>
      `,
      js: `
        const bar = document.querySelector('win-info-bar');
        document.querySelector('win-button').addEventListener('click', () => (bar.open = true));
      `,
    },
  ],
};

export const status: Category = {
  id: 'status-and-info',
  name: 'Status and info',
  glyph: 0xe8f2,
  controls: [
    infoBadge,
    infoBar,
    {
      id: 'progress-bar',
      name: 'ProgressBar',
      glyph: 0xe9d9,
      summary: 'Shows how far something has got.',
      about: 'Use a progress bar for work that takes more than a moment. Without a value it only shows that something is going on.',
      tags: ['win-progress-bar'],
      keywords: 'loading percentage determinate indeterminate',
      examples: [
        {
          title: 'A bar with a value',
          options: [
            { name: 'value', label: 'Value', type: 'number', value: 60, min: 0, max: 100, step: 10 },
            { name: 'indeterminate', label: 'Indeterminate', type: 'boolean', value: false },
            { name: 'paused', label: 'Paused', type: 'boolean', value: false },
            { name: 'error', label: 'Error', type: 'boolean', value: false },
          ],
          html: (v) =>
            `<win-progress-bar label="Upload"${attrs({ value: v.indeterminate ? undefined : v.value, indeterminate: v.indeterminate, paused: v.paused, error: v.error })} style="width: 240px"></win-progress-bar>`,
        },
      ],
    },
    {
      id: 'progress-ring',
      name: 'ProgressRing',
      glyph: 0xf16a,
      summary: 'Spins while something is going on.',
      about: 'Use a progress ring while a part of the page waits for its content. With a value it fills instead of spinning.',
      tags: ['win-progress-ring'],
      keywords: 'loading spinner busy wait',
      examples: [
        {
          title: 'Rings in several sizes',
          html: `
            <win-progress-ring label="Loading" style="width: 16px; height: 16px"></win-progress-ring>
            <win-progress-ring label="Loading"></win-progress-ring>
            <win-progress-ring label="Loading" value="60" style="width: 60px; height: 60px"></win-progress-ring>
          `,
        },
      ],
    },
    {
      id: 'tooltip',
      name: 'ToolTip',
      glyph: 0xe82f,
      summary: 'Says what a control does when the pointer rests on it.',
      about: 'Use a tooltip to name a button that has only an icon, or to give its shortcut. Touch does not show it, so nothing essential goes there.',
      tags: ['win-tooltip'],
      keywords: 'hover hint title',
      examples: [
        {
          title: 'A button with a tooltip',
          html: `
            <win-button appearance="subtle" aria-label="Save">
              <span slot="icon" class="icon">&#xE74E;</span>
              <win-tooltip>Save (Ctrl+S)</win-tooltip>
            </win-button>
          `,
          css: `
            .icon {
              font-family: var(--win-font-family-icons);
            }
          `,
        },
      ],
    },
  ],
};
