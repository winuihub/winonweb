import { attrs } from '../code.js';
import type { Category, Control } from '../types.js';

const breadcrumbBar: Control = {
  id: 'breadcrumb-bar',
  name: 'BreadcrumbBar',
  glyph: 0xe974,
  summary: 'The path to the current page, with a way back to each step.',
  about: 'Use a breadcrumb bar when pages or folders are nested more than two levels deep. In this gallery each control has one at the top of its page. When the path does not fit, its first steps move into a menu.',
  tags: ['win-breadcrumb-bar', 'win-breadcrumb-bar-item'],
  keywords: 'path crumbs trail folders navigation back',
  examples: [
    {
      title: 'A path of links',
      options: [{ name: 'disabled', label: 'Disabled', type: 'boolean', value: false }],
      html: (v) => `
        <win-breadcrumb-bar aria-label="Path"${attrs({ disabled: v.disabled })}>
          <win-breadcrumb-bar-item href="#/">Home</win-breadcrumb-bar-item>
          <win-breadcrumb-bar-item href="#/category/navigation">Navigation</win-breadcrumb-bar-item>
          <win-breadcrumb-bar-item>BreadcrumbBar</win-breadcrumb-bar-item>
        </win-breadcrumb-bar>
      `,
    },
    {
      title: 'Folders that open',
      html: `
        <div>
          <win-breadcrumb-bar aria-label="Folder"></win-breadcrumb-bar>
          <win-list-view aria-label="Folders in it" selection-mode="none" item-click-enabled></win-list-view>
        </div>
      `,
      css: `
        win-list-view {
          width: 280px;
          min-height: 120px;
          margin-top: 8px;
        }
      `,
      js: `
        const folders = {
          Files: ['Documents', 'Pictures'],
          Documents: ['Invoices', 'Letters', 'Reports'],
          Pictures: ['Holiday', 'Screenshots'],
          Reports: ['Spring', 'Autumn'],
        };
        const bar = document.querySelector('win-breadcrumb-bar');
        const list = document.querySelector('win-list-view');

        const elements = (tag, names) => names.map((name) => Object.assign(document.createElement(tag), { textContent: name }));
        const show = (path) => {
          bar.replaceChildren(...elements('win-breadcrumb-bar-item', path));
          list.replaceChildren(...elements('win-list-view-item', folders[path.at(-1)] ?? []));
        };
        const path = () => bar.items.map((item) => item.textContent);

        bar.addEventListener('itemclick', (e) => show(path().slice(0, e.detail.index + 1)));
        list.addEventListener('itemclick', (e) => show([...path(), e.detail.item.textContent]));
        show(['Files', 'Documents', 'Reports']);
      `,
    },
    {
      title: 'A path that does not fit',
      options: [{ name: 'width', label: 'Width', type: 'number', value: 280, min: 60, max: 520, step: 20 }],
      html: (v) => `
        <win-breadcrumb-bar aria-label="Folder" style="width: ${v.width}px">
          <win-breadcrumb-bar-item>Files</win-breadcrumb-bar-item>
          <win-breadcrumb-bar-item>Documents</win-breadcrumb-bar-item>
          <win-breadcrumb-bar-item>Design</win-breadcrumb-bar-item>
          <win-breadcrumb-bar-item>Northwind</win-breadcrumb-bar-item>
          <win-breadcrumb-bar-item>Images</win-breadcrumb-bar-item>
          <win-breadcrumb-bar-item>Folder 1</win-breadcrumb-bar-item>
        </win-breadcrumb-bar>
      `,
    },
    {
      title: 'As the title of a page',
      html: `
        <win-breadcrumb-bar aria-label="Path">
          <win-breadcrumb-bar-item>Settings</win-breadcrumb-bar-item>
          <win-breadcrumb-bar-item>System</win-breadcrumb-bar-item>
          <win-breadcrumb-bar-item>Display</win-breadcrumb-bar-item>
        </win-breadcrumb-bar>
      `,
      css: `
        win-breadcrumb-bar {
          font: var(--win-type-title);
        }
      `,
    },
  ],
};

const navigationView: Control = {
  id: 'navigation-view',
  name: 'NavigationView',
  glyph: 0xe700,
  summary: "An app's main navigation, at the side or on top.",
  about: 'Use a navigation view around the pages of an app. Its pane adapts to its width: this gallery uses one, so make the window narrower to see it.',
  tags: ['win-navigation-view', 'win-navigation-view-item', 'win-navigation-view-item-header', 'win-navigation-view-item-separator'],
  keywords: 'sidebar menu hamburger pane',
  examples: [
    {
      title: 'A pane that shows in several ways',
      options: [
        {
          name: 'mode',
          label: 'Pane display mode',
          type: 'choice',
          value: 'left-compact',
          choices: [['left', 'Left'], ['left-compact', 'Left compact'], ['left-minimal', 'Left minimal'], ['top', 'Top']],
        },
      ],
      html: (v) => `
        <win-navigation-view${attrs({ 'pane-display-mode': v.mode })} label="Pages" header="Home" back-button="collapsed" open-pane-length="220">
          <win-navigation-view-item slot="menu" icon="&#xE80F;" selected>Home</win-navigation-view-item>
          <win-navigation-view-item slot="menu" icon="&#xE715;">Mail</win-navigation-view-item>
          <win-navigation-view-item slot="menu" icon="&#xE787;">Calendar</win-navigation-view-item>
        </win-navigation-view>
      `,
      css: `
        win-navigation-view {
          height: 320px;
        }
      `,
      js: `
        const view = document.querySelector('win-navigation-view');
        view.addEventListener('selectionchanged', (e) => {
          view.header = e.detail.item?.label ?? 'Settings';
        });
      `,
    },
    {
      title: 'Items in an item, in a flyout when the pane is on top',
      options: [
        {
          name: 'mode',
          label: 'Pane display mode',
          type: 'choice',
          value: 'top',
          choices: [['left', 'Left'], ['top', 'Top']],
        },
      ],
      html: (v) => `
        <win-navigation-view${attrs({ 'pane-display-mode': v.mode })} label="Account pages" back-button="collapsed" open-pane-length="220">
          <win-navigation-view-item slot="menu" icon="&#xE80F;" selected>Home</win-navigation-view-item>
          <win-navigation-view-item slot="menu" icon="&#xE77B;">
            Account
            <win-navigation-view-item slot="menu" icon="&#xE715;">Mail</win-navigation-view-item>
            <win-navigation-view-item slot="menu" icon="&#xE787;">Calendar</win-navigation-view-item>
          </win-navigation-view-item>
        </win-navigation-view>
      `,
      css: `
        win-navigation-view {
          height: 320px;
        }
      `,
    },
  ],
};

const selectorBar: Control = {
  id: 'selector-bar',
  name: 'SelectorBar',
  glyph: 0xe8ab,
  summary: 'Switches between a few views of a page.',
  about: 'Use a selector bar for a small, fixed number of views, such as recent, shared and favorite files. For pages that people open and close, use a TabView.',
  tags: ['win-selector-bar', 'win-selector-bar-item'],
  keywords: 'tabs pivot segmented filter views',
  examples: [
    {
      title: 'A bar that switches a view',
      options: [
        { name: 'icons', label: 'Icons', type: 'boolean', value: true },
        { name: 'disabled', label: 'Disable Shared', type: 'boolean', value: false },
      ],
      html: (v) => `
        <div>
          <win-selector-bar aria-label="Files">
            <win-selector-bar-item${v.icons ? ' icon="&#xE823;"' : ''} selected>Recent</win-selector-bar-item>
            <win-selector-bar-item${v.icons ? ' icon="&#xE72D;"' : ''}${attrs({ disabled: v.disabled })}>Shared</win-selector-bar-item>
            <win-selector-bar-item${v.icons ? ' icon="&#xE734;"' : ''}>Favorites</win-selector-bar-item>
          </win-selector-bar>
          <p>Recent files</p>
        </div>
      `,
      css: `
        p {
          margin: 12px;
        }
      `,
      js: `
        document.querySelector('win-selector-bar').addEventListener('selectionchanged', (e) => {
          document.querySelector('p').textContent = \`\${e.detail.item.textContent} files\`;
        });
      `,
    },
    {
      title: 'Icons only',
      html: `
        <win-selector-bar aria-label="Layout" selected-index="0">
          <win-selector-bar-item icon="&#xE8A9;" aria-label="Grid"></win-selector-bar-item>
          <win-selector-bar-item icon="&#xE8FD;" aria-label="List"></win-selector-bar-item>
        </win-selector-bar>
      `,
    },
    {
      title: 'More items than fit',
      options: [{ name: 'index', label: 'Selected index', type: 'number', value: 11, min: 0, max: 11 }],
      html: (v) => `
        <win-selector-bar aria-label="Month" selected-index="${v.index}" style="max-width: 320px">
${'January February March April May June July August September October November December'
  .split(' ')
  .map((m) => `          <win-selector-bar-item>${m}</win-selector-bar-item>`)
  .join('\n')}
        </win-selector-bar>
      `,
    },
  ],
};

const tabView: Control = {
  id: 'tab-view',
  name: 'TabView',
  glyph: 0xe7c4,
  summary: 'Tabs for documents that people open, close and move.',
  about: 'Use a tab view when people decide what is open, as in a browser or an editor. For views that are always there, use a SelectorBar.',
  tags: ['win-tab-view', 'win-tab-view-item'],
  keywords: 'tabs documents browser close add reorder',
  examples: [
    {
      title: 'Tabs that can be added, closed and dragged',
      options: [
        {
          name: 'width',
          label: 'Tab width mode',
          type: 'choice',
          value: 'equal',
          choices: [['equal', 'Equal'], ['size-to-content', 'Size to content'], ['compact', 'Compact']],
        },
        {
          name: 'close',
          label: 'Close buttons',
          type: 'choice',
          value: 'auto',
          choices: [['auto', 'Auto'], ['pointer-over', 'On pointer over']],
        },
        { name: 'add', label: 'Add button', type: 'boolean', value: true },
      ],
      html: (v) => `
        <win-tab-view label="Documents"${attrs({
          'tab-width-mode': v.width !== 'equal' && v.width,
          'close-button-overlay-mode': v.close !== 'auto' && v.close,
          'no-add-tab-button': !v.add,
        })}>
          <win-tab-view-item header="Document 1" icon="&#xE8A5;"><p>Document 1</p></win-tab-view-item>
          <win-tab-view-item header="Document 2" icon="&#xE8A5;"><p>Document 2</p></win-tab-view-item>
          <win-tab-view-item header="Document 3" icon="&#xE8A5;"><p>Document 3</p></win-tab-view-item>
        </win-tab-view>
      `,
      css: `
        win-tab-view {
          height: 160px;
        }
        p {
          margin: 16px;
        }
      `,
      js: `
        // The view asks; the page decides what opens and closes.
        const view = document.querySelector('win-tab-view');
        let count = 3;
        view.addEventListener('tabcloserequested', (e) => e.detail.item.remove());
        view.addEventListener('addtabbuttonclick', () => {
          count++;
          view.insertAdjacentHTML('beforeend', \`
            <win-tab-view-item header="Document \${count}" icon="&#xE8A5;">
              <p>Document \${count}</p>
            </win-tab-view-item>\`);
          view.selectedItem = view.lastElementChild;
        });
      `,
    },
    {
      title: 'A tab that stays, and a footer',
      html: `
        <win-tab-view label="Reports" no-add-tab-button>
          <win-tab-view-item header="Overview" icon="&#xE80F;" no-close><p>This tab has no close button.</p></win-tab-view-item>
          <win-tab-view-item header="Sales" icon="&#xE9D2;" no-close><p>Sales</p></win-tab-view-item>
          <win-tab-view-item header="Archive" icon="&#xE7B8;" no-close disabled><p>Archive</p></win-tab-view-item>
          <win-button slot="tab-strip-footer" style="align-self: end">Share</win-button>
        </win-tab-view>
      `,
      css: `
        win-tab-view {
          height: 120px;
        }
        p {
          margin: 16px;
        }
      `,
    },
  ],
};

export const navigation: Category = {
  id: 'navigation',
  name: 'Navigation',
  glyph: 0xe700,
  controls: [breadcrumbBar, navigationView, selectorBar, tabView],
};
