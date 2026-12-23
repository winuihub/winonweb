import { attrs } from '../code.js';
import type { Category } from '../types.js';

const person = (name: string, job: string) => `
              <win-list-view-item value="${name}">
                <span class="person">
                  <span class="name">${name}</span>
                  <span class="job">${job}</span>
                </span>
              </win-list-view-item>`;

export const collections: Category = {
  id: 'collections',
  name: 'Collections',
  glyph: 0xe80a,
  controls: [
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
  ],
};
