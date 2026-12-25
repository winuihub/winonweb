import { attrs } from '../code.js';
import type { Category } from '../types.js';

const person = (name: string, job: string) => `
              <win-list-view-item value="${name}">
                <span class="person">
                  <span class="name">${name}</span>
                  <span class="job">${job}</span>
                </span>
              </win-list-view-item>`;

const photo = (name: string, from: string, to: string) => `
                <win-grid-view-item>
                  <div class="photo" role="img" aria-label="${name}" style="background: linear-gradient(${from}, ${to})"></div>
                </win-grid-view-item>`;
const tile = (name: string, glyph: string) => `
              <win-grid-view-item value="${name}">
                <span class="tile"><span class="icon" aria-hidden="true">&#x${glyph};</span>${name}</span>
              </win-grid-view-item>`;

const row = (icon: string, name: string) => `<span class="row"><span class="icon" aria-hidden="true">&#x${icon};</span>${name}</span>`;

export const collections: Category = {
  id: 'collections',
  name: 'Collections',
  glyph: 0xe80a,
  controls: [
    {
      id: 'grid-view',
      name: 'GridView',
      glyph: 0xf0e2,
      isNew: true,
      summary: 'Pictures or tiles in rows, to choose from or to open.',
      about: 'Use a grid view when people know the items by how they look, such as photos, covers or apps. All items have the size of the first one, and as many are next to each other as fit. For items that are mostly text, use a ListView.',
      tags: ['win-grid-view', 'win-grid-view-item', 'win-grid-view-group'],
      keywords: 'tiles pictures photos images thumbnails gallery cards wrap grid collection select multiple check box',
      examples: [
        {
          title: 'Choosing pictures',
          options: [
            {
              name: 'mode',
              label: 'Selection mode',
              type: 'choice',
              value: 'multiple',
              choices: [['none', 'None'], ['single', 'Single'], ['multiple', 'Multiple'], ['extended', 'Extended']],
            },
            { name: 'boxes', label: 'Check boxes (multiple)', type: 'boolean', value: true },
            { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
          ],
          html: (v) => `
            <div>
              <win-grid-view aria-label="Photos"${attrs({
                'selection-mode': v.mode !== 'single' && v.mode,
                'no-check-boxes': !v.boxes,
                disabled: v.disabled,
              })}>${photo('Lake', '#8ec5fc', '#2b6cb0')}${photo('Sunset', '#fbd786', '#c6426e')}${photo('Forest', '#a8e063', '#2f6b3a')}${photo('Dunes', '#fceabb', '#c79a4b')}${photo('Night', '#45526e', '#141e30')}${photo('Heather', '#dcb0f2', '#6a3093')}
              </win-grid-view>
              <p><output>Nothing is selected.</output></p>
            </div>
          `,
          css: `
            win-grid-view {
              width: min(100%, 482px);
            }
            .photo {
              width: 156px;
              height: 104px;
            }
            p {
              margin: 12px 0 0;
            }
          `,
          js: `
            const grid = document.querySelector('win-grid-view');

            grid.addEventListener('selectionchanged', () => {
              const count = grid.selectedItems.length;
              document.querySelector('output').textContent = count ? count + ' selected' : 'Nothing is selected.';
            });
          `,
        },
        {
          title: 'Pressing a tile to open it',
          html: `
            <div>
              <win-grid-view aria-label="Settings" selection-mode="none" item-click-enabled>${tile('Sound', 'E767')}${tile('Mail', 'E715')}${tile('Calendar', 'E787')}${tile('Contacts', 'E77B')}
              </win-grid-view>
              <p><output>Nothing is open.</output></p>
            </div>
          `,
          css: `
            win-grid-view {
              width: min(100%, 420px);
            }
            win-grid-view-item::part(fill) {
              border: 1px solid var(--win-card-stroke-color-default);
            }
            .tile {
              display: grid;
              place-content: center;
              justify-items: center;
              gap: 8px;
              width: 96px;
              height: 88px;
            }
            .icon {
              font: 24px/1 var(--win-font-family-icons);
            }
            p {
              margin: 12px 0 0;
            }
          `,
          js: `
            document.querySelector('win-grid-view').addEventListener('itemclick', (e) => {
              document.querySelector('output').textContent = e.detail.item.value + ' is open.';
            });
          `,
        },
        {
          title: 'Groups',
          options: [{ name: 'height', label: 'Height', type: 'number', value: 240, min: 160, max: 440, step: 20 }],
          html: (v) => `
            <win-grid-view aria-label="Photos by place" style="width: min(100%, 330px); height: ${v.height}px">
              <win-grid-view-group header="Norway">${photo('Fjord', '#8ec5fc', '#2b6cb0')}${photo('Pines', '#a8e063', '#2f6b3a')}${photo('Aurora', '#7ff0c0', '#1b4f5c')}${photo('Harbor', '#c3d7e8', '#51708c')}
              </win-grid-view-group>
              <win-grid-view-group header="Morocco">${photo('Dunes', '#fceabb', '#c79a4b')}${photo('Market', '#fbd786', '#c6426e')}${photo('Night', '#45526e', '#141e30')}
              </win-grid-view-group>
            </win-grid-view>
          `,
          css: `
            .photo {
              width: 104px;
              height: 72px;
            }
          `,
        },
        {
          title: 'Adding and removing',
          options: [{ name: 'motion', label: 'Items move', type: 'boolean', value: true }],
          html: (v) => `
            <div>
              <win-grid-view aria-label="Numbers" selection-mode="extended"${attrs({ 'no-item-transitions': !v.motion })}>
                <win-grid-view-item><span class="number">1</span></win-grid-view-item>
                <win-grid-view-item><span class="number">2</span></win-grid-view-item>
                <win-grid-view-item><span class="number">3</span></win-grid-view-item>
                <win-grid-view-item><span class="number">4</span></win-grid-view-item>
                <win-grid-view-item><span class="number">5</span></win-grid-view-item>
              </win-grid-view>
              <div class="buttons">
                <win-button id="add">Add</win-button>
                <win-button id="remove">Remove</win-button>
              </div>
            </div>
          `,
          css: `
            win-grid-view {
              width: 340px;
              min-height: 170px;
            }
            win-grid-view-item::part(fill) {
              background: var(--win-card-background-fill-color-default);
              border: 1px solid var(--win-card-stroke-color-default);
            }
            .number {
              display: grid;
              place-items: center;
              width: 80px;
              height: 76px;
            }
            .buttons {
              display: flex;
              gap: 8px;
            }
          `,
          js: `
            const grid = document.querySelector('win-grid-view');
            let next = 6;

            document.querySelector('#add').addEventListener('click', () => {
              const item = document.createElement('win-grid-view-item');
              item.innerHTML = '<span class="number">' + next++ + '</span>';
              grid.prepend(item);
            });
            document.querySelector('#remove').addEventListener('click', () => {
              (grid.selectedItem ?? grid.items[0])?.remove();
            });
          `,
        },
      ],
    },
    {
      id: 'list-view',
      name: 'ListView',
      glyph: 0xe8fd,
      summary: 'A list of items to choose from, or to open.',
      about: 'Use a list view for things of the same kind, one below the other, such as messages, files or people. People can choose one or more, or press one to open it. For a few fixed choices, use RadioButtons or a ComboBox.',
      tags: ['win-list-view', 'win-list-view-item', 'win-list-view-group'],
      keywords: 'listbox items rows collection select multiple check box table',
      examples: [
        {
          title: 'Choosing from a list',
          options: [
            {
              name: 'mode',
              label: 'Selection mode',
              type: 'choice',
              value: 'single',
              choices: [['none', 'None'], ['single', 'Single'], ['multiple', 'Multiple'], ['extended', 'Extended']],
            },
            { name: 'boxes', label: 'Check boxes (multiple)', type: 'boolean', value: true },
            { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
          ],
          html: (v) => `
            <div>
              <win-list-view aria-label="Fruit"${attrs({
                'selection-mode': v.mode !== 'single' && v.mode,
                'no-check-boxes': !v.boxes,
                disabled: v.disabled,
              })}>
                <win-list-view-item>Apple</win-list-view-item>
                <win-list-view-item>Banana</win-list-view-item>
                <win-list-view-item>Cherry</win-list-view-item>
                <win-list-view-item disabled>Mango (sold out)</win-list-view-item>
                <win-list-view-item>Orange</win-list-view-item>
              </win-list-view>
              <p><output>Nothing is selected.</output></p>
            </div>
          `,
          css: `
            win-list-view {
              width: 280px;
            }
            p {
              margin: 12px 0 0;
            }
          `,
          js: `
            const list = document.querySelector('win-list-view');

            list.addEventListener('selectionchanged', () => {
              const names = list.selectedItems.map((item) => item.textContent);
              document.querySelector('output').textContent = names.length
                ? 'Selected: ' + names.join(', ')
                : 'Nothing is selected.';
            });
          `,
        },
        {
          title: 'Pressing an item to open it',
          html: `
            <div>
              <win-list-view aria-label="People" selection-mode="none" item-click-enabled>${person('Ana Lima', 'Designer')}${person('Ben Okafor', 'Engineer')}${person('Chloe Martin', 'Writer')}
              </win-list-view>
              <p><output>Press someone.</output></p>
            </div>
          `,
          css: `
            win-list-view {
              width: 280px;
            }
            .person {
              display: flex;
              flex-direction: column;
              padding-block: 8px;
            }
            .job {
              color: var(--win-text-fill-color-secondary);
              font-size: 12px;
              line-height: 16px;
            }
            p {
              margin: 12px 0 0;
            }
          `,
          js: `
            document.querySelector('win-list-view').addEventListener('itemclick', (e) => {
              document.querySelector('output').textContent = 'Opened ' + e.detail.item.value + '.';
            });
          `,
        },
        {
          title: 'Groups, with headers that stay in view',
          options: [{ name: 'height', label: 'Height', type: 'number', value: 260, min: 120, max: 480, step: 20 }],
          html: (v) => `
            <win-list-view aria-label="Food" selected-index="1" style="width: 280px; height: ${v.height}px">
              <win-list-view-group header="Fruit">
                <win-list-view-item>Apple</win-list-view-item>
                <win-list-view-item>Banana</win-list-view-item>
                <win-list-view-item>Cherry</win-list-view-item>
                <win-list-view-item>Mango</win-list-view-item>
              </win-list-view-group>
              <win-list-view-group header="Vegetables">
                <win-list-view-item>Carrot</win-list-view-item>
                <win-list-view-item>Leek</win-list-view-item>
                <win-list-view-item>Onion</win-list-view-item>
                <win-list-view-item>Spinach</win-list-view-item>
              </win-list-view-group>
            </win-list-view>
          `,
        },
        {
          title: 'Adding and removing items',
          options: [{ name: 'motion', label: 'The items move', type: 'boolean', value: true }],
          html: (v) => `
            <div>
              <div class="row">
                <win-button id="add">Add</win-button>
                <win-button id="remove" disabled>Remove selected</win-button>
              </div>
              <win-list-view aria-label="Tasks" selection-mode="extended"${attrs({ 'no-item-transitions': !v.motion })}>
                <win-list-view-item>Task 1</win-list-view-item>
                <win-list-view-item>Task 2</win-list-view-item>
                <win-list-view-item>Task 3</win-list-view-item>
              </win-list-view>
            </div>
          `,
          css: `
            .row {
              display: flex;
              gap: 8px;
              margin-block-end: 12px;
            }
            win-list-view {
              width: 280px;
              height: 200px;
            }
          `,
          js: `
            const list = document.querySelector('win-list-view');
            const remove = document.querySelector('#remove');
            let count = 3;

            document.querySelector('#add').addEventListener('click', () => {
              const item = document.createElement('win-list-view-item');
              item.textContent = 'Task ' + ++count;
              if (list.selectedItem) list.selectedItem.after(item);
              else list.append(item);
              item.scrollIntoView({ block: 'nearest' });
            });
            remove.addEventListener('click', () => {
              for (const item of list.selectedItems) item.remove();
            });
            list.addEventListener('selectionchanged', () => {
              remove.disabled = !list.selectedItems.length;
            });
          `,
        },
      ],
    },
    {
      id: 'table-view',
      name: 'TableView',
      glyph: 0xe80a,
      isNew: true,
      summary: 'Rows and columns of data, to sort, to resize and to select from.',
      about: 'Use a table view when things have several values that people compare, such as files with a date and a size. When each is one text or one picture, use a ListView or a GridView.',
      tags: ['win-table-view', 'win-table-view-column'],
      keywords: 'data grid datagrid spreadsheet columns rows cells sort resize header details list',
      examples: [
        {
          title: 'Sorting, resizing and selecting',
          options: [
            {
              name: 'density',
              label: 'Density',
              type: 'choice',
              value: 'standard',
              choices: [['compact', 'Compact'], ['standard', 'Standard'], ['comfortable', 'Comfortable']],
            },
            {
              name: 'lines',
              label: 'Grid lines',
              type: 'choice',
              value: 'all',
              choices: [['all', 'All'], ['horizontal', 'Horizontal'], ['vertical', 'Vertical'], ['none', 'None']],
            },
            { name: 'sort', label: 'Can be sorted', type: 'boolean', value: true },
            { name: 'resize', label: 'Columns can be resized', type: 'boolean', value: true },
            { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
          ],
          html: (v) => `
            <div class="people">
              <win-table-view aria-label="People"${attrs({
                density: v.density !== 'standard' && v.density,
                'grid-lines-visibility': v.lines !== 'all' && v.lines,
                'no-sort': !v.sort,
                'no-resize': !v.resize,
                disabled: v.disabled,
              })}>
                <win-table-view-column header="Name" binding="name" width="*" sort-direction="ascending"></win-table-view-column>
                <win-table-view-column header="City" binding="home.city" width="*"></win-table-view-column>
                <win-table-view-column header="Age" binding="age" width="80"></win-table-view-column>
              </win-table-view>
              <p><output>Nobody is selected.</output></p>
            </div>
          `,
          css: `
            .people {
              width: 100%;
            }
            p {
              margin: 12px 0 0;
            }
          `,
          js: `
            const table = document.querySelector('win-table-view');

            table.itemsSource = [
              { name: 'Emma', home: { city: 'Oslo' }, age: 34 },
              { name: 'Liam', home: { city: 'Lisbon' }, age: 28 },
              { name: 'Olivia', home: { city: 'Berlin' }, age: 41 },
              { name: 'Noah', home: { city: 'Madrid' }, age: 19 },
              { name: 'Ava', home: { city: 'Zagreb' }, age: 56 },
            ];
            table.addEventListener('selectionchanged', (e) => {
              const person = e.detail.item;
              document.querySelector('output').textContent = person ? person.name + ' is selected.' : 'Nobody is selected.';
            });
          `,
        },
        {
          title: 'Cells with something else in them',
          html: `
            <win-table-view aria-label="Orders">
              <win-table-view-column id="number" header="Order" binding="number" width="auto"></win-table-view-column>
              <win-table-view-column id="date" header="Date" binding="date"></win-table-view-column>
              <win-table-view-column id="total" header="Total" binding="total"></win-table-view-column>
              <win-table-view-column id="done" header="Done" binding="done" width="*"></win-table-view-column>
              <win-table-view-column id="open" header="Details" no-resize width="auto"></win-table-view-column>
            </win-table-view>
          `,
          css: `
            win-table-view {
              width: 100%;
            }
          `,
          js: `
            const column = (id) => document.querySelector('#' + id);
            const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });
            const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'EUR' });

            column('date').cellTemplate = (order) => date.format(order.date);
            column('total').cellTemplate = (order) => money.format(order.total);
            column('done').cellTemplate = (order) => {
              const bar = document.createElement('win-progress-bar');
              bar.value = order.done;
              bar.ariaLabel = 'Progress of order ' + order.number;
              bar.style.flex = '1';
              return bar;
            };
            column('open').cellTemplate = (order) => {
              const button = document.createElement('win-button');
              button.textContent = 'Open';
              button.ariaLabel = 'Open order ' + order.number;
              return button;
            };

            document.querySelector('win-table-view').itemsSource = [
              { number: 1041, date: new Date(2026, 10, 3), total: 129.5, done: 100 },
              { number: 1042, date: new Date(2026, 11, 14), total: 18, done: 60 },
              { number: 1043, date: new Date(2026, 9, 27), total: 1240, done: 25 },
            ];
          `,
        },
        {
          title: 'Many rows, a filter, and a text for when nothing is left',
          html: `
            <div class="cities">
              <win-text-box type="search" placeholder="Find a city" aria-label="Find a city"></win-text-box>
              <win-table-view aria-label="Cities">
                <win-table-view-column header="City" binding="city" width="2*"></win-table-view-column>
                <win-table-view-column header="Country" binding="country" width="2*"></win-table-view-column>
                <win-table-view-column header="Visits" binding="visits" sort-cycle="descending-ascending-none" width="*"></win-table-view-column>
                <span slot="empty">No city has that name.</span>
              </win-table-view>
            </div>
          `,
          css: `
            .cities {
              display: grid;
              gap: 12px;
              width: 100%;
            }
            win-text-box {
              width: 240px;
            }
            win-table-view {
              height: 262px;
              --win-table-view-alternating-row-background: var(--win-subtle-fill-color-tertiary);
            }
          `,
          js: `
            const names = [
              ['Amsterdam', 'Netherlands'], ['Athens', 'Greece'], ['Berlin', 'Germany'], ['Bern', 'Switzerland'],
              ['Copenhagen', 'Denmark'], ['Dublin', 'Ireland'], ['Helsinki', 'Finland'], ['Lisbon', 'Portugal'],
              ['Madrid', 'Spain'], ['Oslo', 'Norway'], ['Paris', 'France'], ['Prague', 'Czechia'],
              ['Rome', 'Italy'], ['Stockholm', 'Sweden'], ['Vienna', 'Austria'], ['Warsaw', 'Poland'],
            ];
            const cities = names.map(([city, country], i) => ({ city, country, visits: (i * 7919) % 1000 }));
            const table = document.querySelector('win-table-view');

            table.itemsSource = cities;
            document.querySelector('win-text-box').addEventListener('input', (e) => {
              const text = e.target.value.toLowerCase();
              table.itemsSource = cities.filter((item) => item.city.toLowerCase().includes(text));
            });
          `,
        },
      ],
    },
    {
      id: 'tree-view',
      name: 'TreeView',
      glyph: 0xe8c4,
      isNew: true,
      summary: 'Items in items, such as folders and files, that open and close.',
      about: 'Use a tree view when things are in other things, several levels deep, and people need to see where they are. For one level, use a ListView. For the pages of an app, use a NavigationView.',
      tags: ['win-tree-view', 'win-tree-view-item'],
      keywords: 'hierarchy folders files nested nodes outline explorer expand collapse check box levels',
      examples: [
        {
          title: 'Choosing an item',
          options: [
            {
              name: 'mode',
              label: 'Selection mode',
              type: 'choice',
              value: 'single',
              choices: [['none', 'None'], ['single', 'Single'], ['multiple', 'Multiple']],
            },
            { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
          ],
          html: (v) => `
            <div>
              <win-tree-view aria-label="Documents"${attrs({ 'selection-mode': v.mode !== 'single' && v.mode, disabled: v.disabled })}>
                <win-tree-view-item expanded>
                  Work
                  <win-tree-view-item expanded>
                    Budget
                    <win-tree-view-item>2025</win-tree-view-item>
                    <win-tree-view-item>2026</win-tree-view-item>
                  </win-tree-view-item>
                  <win-tree-view-item>Plan</win-tree-view-item>
                </win-tree-view-item>
                <win-tree-view-item>
                  Personal
                  <win-tree-view-item>Photos</win-tree-view-item>
                  <win-tree-view-item>Recipes</win-tree-view-item>
                </win-tree-view-item>
                <win-tree-view-item>Read me</win-tree-view-item>
              </win-tree-view>
              <p><output>Nothing is selected.</output></p>
            </div>
          `,
          css: `
            win-tree-view {
              width: 300px;
              min-height: 256px;
            }
            p {
              margin: 12px 0 0;
            }
          `,
          js: `
            const tree = document.querySelector('win-tree-view');

            tree.addEventListener('selectionchanged', () => {
              const count = tree.selectedItems.length;
              document.querySelector('output').textContent = count ? count + ' selected' : 'Nothing is selected.';
            });
          `,
        },
        {
          title: 'Icons',
          html: `
            <win-tree-view aria-label="Files">
              <win-tree-view-item expanded>
                ${row('E8B7', 'Pictures')}
                <win-tree-view-item>${row('E91B', 'Lake.jpg')}</win-tree-view-item>
                <win-tree-view-item>${row('E91B', 'Forest.jpg')}</win-tree-view-item>
              </win-tree-view-item>
              <win-tree-view-item expanded>
                ${row('E8B7', 'Documents')}
                <win-tree-view-item>${row('E8A5', 'Plan.docx')}</win-tree-view-item>
              </win-tree-view-item>
            </win-tree-view>
          `,
          css: `
            win-tree-view {
              width: 300px;
            }
            .row {
              display: flex;
              gap: 8px;
              align-items: center;
              line-height: 20px;
            }
            .icon {
              font: 16px/1 var(--win-font-family-icons);
            }
          `,
        },
        {
          title: 'Loading children when they are needed',
          html: `
            <win-tree-view aria-label="Numbers">
              <win-tree-view-item value="1" has-unrealized-children>1</win-tree-view-item>
              <win-tree-view-item value="2" has-unrealized-children>2</win-tree-view-item>
            </win-tree-view>
          `,
          css: `
            win-tree-view {
              width: 300px;
              height: 256px;
            }
          `,
          js: `
            document.querySelector('win-tree-view').addEventListener('expanding', (e) => {
              const parent = e.detail.item;
              if (!parent.hasUnrealizedChildren) return;
              for (let i = 1; i <= 3; i++) {
                const item = document.createElement('win-tree-view-item');
                item.value = item.textContent = parent.value + '.' + i;
                item.hasUnrealizedChildren = true;
                parent.append(item);
              }
              parent.hasUnrealizedChildren = false;
            });
          `,
        },
      ],
    },
  ],
};
