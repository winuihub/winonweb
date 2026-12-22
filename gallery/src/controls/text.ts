import { attrs } from '../code.js';
import type { Category, Option } from '../types.js';

const DISABLED: Option = { name: 'disabled', label: 'Disabled', type: 'boolean', value: false };

export const text: Category = {
  id: 'text',
  name: 'Text',
  glyph: 0xe8d2,
  controls: [
    {
      id: 'auto-suggest-box',
      name: 'AutoSuggestBox',
      glyph: 0xe721,
      summary: 'Suggests what to enter while people type.',
      about: 'Use an auto-suggest box to search, or to pick from more than a list can show. You decide what it suggests, so the suggestions can come from a server.',
      tags: ['win-auto-suggest-box', 'win-auto-suggest-box-item'],
      keywords: 'search find autocomplete typeahead combobox input',
      examples: [
        {
          title: 'Suggestions for a text',
          options: [
            { name: 'header', label: 'Header', type: 'text', value: 'Cat breed' },
            DISABLED,
          ],
          html: (v) =>
            `<win-auto-suggest-box${attrs({ header: v.header, placeholder: 'Try "short" or "blue"', disabled: v.disabled })} style="width: 300px"></win-auto-suggest-box>`,
          js: `
            const cats = ['Abyssinian', 'American Shorthair', 'Bengal', 'British Shorthair', 'Burmese',
              'Exotic Shorthair', 'Maine Coon', 'Oriental Shorthair', 'Persian', 'Russian Blue', 'Siamese'];
            const box = document.querySelector('win-auto-suggest-box');

            box.addEventListener('textchanged', (e) => {
              // Not when the arrow keys put a suggestion in the box.
              if (e.detail.reason !== 'user-input') return;
              const text = e.detail.text.toLowerCase();
              box.itemsSource = text ? cats.filter((cat) => cat.toLowerCase().includes(text)) : [];
            });
          `,
        },
        {
          title: 'A search with objects',
          html: `
            <div>
              <win-auto-suggest-box query-icon="&#xE721;" placeholder="Search cities" aria-label="Search cities"
                text-member-path="name" style="width: 300px"></win-auto-suggest-box>
              <p><output>Type "o", then press Enter or choose a city.</output></p>
            </div>
          `,
          js: `
            const cities = [
              { name: 'Cairo', country: 'Egypt' },
              { name: 'London', country: 'United Kingdom' },
              { name: 'Oslo', country: 'Norway' },
              { name: 'Porto', country: 'Portugal' },
              { name: 'Toronto', country: 'Canada' },
            ];
            const box = document.querySelector('win-auto-suggest-box');

            box.addEventListener('textchanged', (e) => {
              if (e.detail.reason !== 'user-input') return;
              const text = e.detail.text.toLowerCase();
              box.itemsSource = text ? cities.filter((city) => city.name.toLowerCase().includes(text)) : [];
            });

            box.addEventListener('querysubmitted', (e) => {
              const { queryText, chosenSuggestion } = e.detail;
              document.querySelector('output').textContent = chosenSuggestion
                ? \`\${chosenSuggestion.name} is in \${chosenSuggestion.country}\`
                : \`Search for "\${queryText}"\`;
            });
          `,
        },
      ],
    },
    {
      id: 'number-box',
      name: 'NumberBox',
      glyph: 0xe8ef,
      summary: 'Takes a number, and can work out a sum.',
      about: 'Use a number box for an exact number. It rejects what is not one, and can step the value with buttons and the arrow keys.',
      tags: ['win-number-box'],
      keywords: 'input spinner stepper calculator',
      examples: [
        {
          title: 'With spin buttons',
          options: [
            {
              name: 'spin',
              label: 'Spin buttons',
              type: 'choice',
              value: 'inline',
              choices: [['hidden', 'Hidden'], ['inline', 'Inline'], ['compact', 'Compact']],
            },
            DISABLED,
          ],
          html: (v) =>
            `<win-number-box header="Quantity" value="10" min="0"${attrs({ 'spin-buttons': v.spin !== 'hidden' && v.spin, disabled: v.disabled })}></win-number-box>`,
        },
      ],
    },
    {
      id: 'password-box',
      name: 'PasswordBox',
      glyph: 0xe72e,
      summary: 'Takes a password without showing it.',
      about: 'Use a password box for anything that others should not read. A button shows the text while it is held down.',
      tags: ['win-password-box'],
      keywords: 'input secret login reveal',
      examples: [
        {
          title: 'With a reveal button',
          options: [
            {
              name: 'reveal',
              label: 'Reveal mode',
              type: 'choice',
              value: 'peek',
              choices: [['peek', 'Peek'], ['hidden', 'Hidden'], ['visible', 'Visible']],
            },
            DISABLED,
          ],
          html: (v) =>
            `<win-password-box header="Password" placeholder="Enter your password"${attrs({ 'reveal-mode': v.reveal !== 'peek' && v.reveal, disabled: v.disabled })} style="width: 280px"></win-password-box>`,
        },
      ],
    },
    {
      id: 'text-box',
      name: 'TextBox',
      glyph: 0xe8d2,
      summary: 'Takes a line of text.',
      about: 'Use a text box for short free text. Give it a header, so that people know what it is for once they have typed.',
      tags: ['win-text-box'],
      keywords: 'input field entry',
      examples: [
        {
          title: 'With a header and a placeholder',
          options: [
            { name: 'header', label: 'Header', type: 'text', value: 'Name' },
            { name: 'placeholder', label: 'Placeholder', type: 'text', value: 'Enter your name' },
            DISABLED,
          ],
          html: (v) =>
            `<win-text-box${attrs({ header: v.header, placeholder: v.placeholder, disabled: v.disabled })} style="width: 280px"></win-text-box>`,
        },
      ],
    },
  ],
};

export const toolkit: Category = {
  id: 'community-toolkit',
  name: 'Community Toolkit',
  glyph: 0xe74c,
  controls: [
    {
      id: 'segmented',
      name: 'Segmented',
      glyph: 0xf0e2,
      summary: 'A row of choices, one or more of which are on.',
      about: 'Use a segmented control for a few choices that belong together, such as the layout of a list or the style of a text. For the views of a page, a SelectorBar is lighter. From the Windows Community Toolkit.',
      tags: ['win-segmented', 'win-segmented-item'],
      keywords: 'segment toggle button group pivot switch choice wct',
      examples: [
        {
          title: 'Switch a view',
          options: [
            {
              name: 'look',
              label: 'Appearance',
              type: 'choice',
              value: 'standard',
              choices: [['standard', 'Standard'], ['pivot', 'Pivot'], ['button', 'Button']],
            },
            { name: 'icons', label: 'Icons', type: 'boolean', value: true },
            { name: 'item', label: 'Disable Layouts', type: 'boolean', value: false },
            DISABLED,
          ],
          html: (v) => `
            <div>
              <win-segmented aria-label="View"${attrs({ appearance: v.look !== 'standard' && v.look, disabled: v.disabled })} selected-index="0">
                <win-segmented-item${v.icons ? ' icon="&#xE8FD;"' : ''}>Items</win-segmented-item>
                <win-segmented-item${v.icons ? ' icon="&#xF0E2;"' : ''}${attrs({ disabled: v.item })}>Layouts</win-segmented-item>
                <win-segmented-item${v.icons ? ' icon="&#xE8BF;"' : ''}>Data</win-segmented-item>
              </win-segmented>
              <p>Items</p>
            </div>
          `,
          css: `
            p {
              margin: 12px 0 0;
            }
          `,
          js: `
            document.querySelector('win-segmented').addEventListener('selectionchanged', (e) => {
              document.querySelector('p').textContent = e.detail.item.textContent;
            });
          `,
        },
        {
          title: 'More than one choice, with icons only',
          options: [{ name: 'multiple', label: 'Multiple selection', type: 'boolean', value: true }],
          html: (v) => `
            <win-segmented aria-label="Text style"${attrs({ 'selection-mode': v.multiple && 'multiple' })}>
              <win-segmented-item icon="&#xE8DD;" aria-label="Bold" selected></win-segmented-item>
              <win-segmented-item icon="&#xE8DB;" aria-label="Italic"></win-segmented-item>
              <win-segmented-item icon="&#xE8DC;" aria-label="Underline"></win-segmented-item>
            </win-segmented>
          `,
        },
        {
          title: 'Sharing a width',
          options: [{ name: 'width', label: 'Width', type: 'number', value: 360, min: 80, max: 480, step: 20 }],
          html: (v) => `
            <win-segmented aria-label="Period" selected-index="1" style="width: ${v.width}px">
              <win-segmented-item>Day</win-segmented-item>
              <win-segmented-item>Week</win-segmented-item>
              <win-segmented-item>Month</win-segmented-item>
            </win-segmented>
          `,
        },
      ],
    },
    {
      id: 'settings-card',
      name: 'SettingsCard',
      glyph: 0xe713,
      summary: 'A row of a settings page.',
      about: 'Use settings cards as Windows Settings does: what the setting is on one side, its control on the other. From the Windows Community Toolkit.',
      tags: ['win-settings-card'],
      keywords: 'preferences option row wct',
      examples: [
        {
          title: 'A card with a control',
          options: [DISABLED],
          html: (v) => `
            <win-settings-card icon="&#xE790;" header="Night light" description="Warmer colors in the evening"${attrs({ disabled: v.disabled })}>
              <win-toggle-switch></win-toggle-switch>
            </win-settings-card>
          `,
        },
        {
          title: 'A card that is a button',
          html: `<win-settings-card icon="&#xE774;" header="Language" description="Opens another page" click-enabled></win-settings-card>`,
        },
      ],
    },
    {
      id: 'settings-expander',
      name: 'SettingsExpander',
      glyph: 0xe8b7,
      summary: 'A row of a settings page that opens to more rows.',
      about: 'Use a settings expander for a setting with others under it. From the Windows Community Toolkit.',
      tags: ['win-settings-expander'],
      keywords: 'preferences group accordion wct',
      examples: [
        {
          title: 'A row with two more',
          html: `
            <win-settings-expander icon="&#xE91B;" header="Background" description="What is behind your windows" expanded>
              <win-combo-box aria-label="Background">
                <win-combo-box-item selected>Picture</win-combo-box-item>
                <win-combo-box-item>Solid color</win-combo-box-item>
              </win-combo-box>
              <win-settings-card slot="items" header="Choose a photo">
                <win-button>Browse photos</win-button>
              </win-settings-card>
              <win-settings-card slot="items" header="Show it on the lock screen">
                <win-toggle-switch></win-toggle-switch>
              </win-settings-card>
            </win-settings-expander>
          `,
        },
      ],
    },
  ],
};
