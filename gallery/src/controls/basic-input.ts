import { attrs, escape } from '../code.js';
import type { Category, Control } from '../types.js';

const ICON_CSS = `
  .icon {
    font-family: var(--win-font-family-icons);
  }
`;

const button: Control = {
  id: 'button',
  name: 'Button',
  glyph: 0xe8b0,
  summary: 'Runs a command when it is pressed.',
  about: 'Use a button to start an action at once, such as saving a file or sending a form. For going to another page, use a HyperlinkButton.',
  tags: ['win-button'],
  keywords: 'click command submit accent subtle',
  examples: [
    {
      title: 'A simple button',
      options: [
        {
          name: 'appearance',
          label: 'Appearance',
          type: 'choice',
          value: 'standard',
          choices: [['standard', 'Standard'], ['accent', 'Accent'], ['subtle', 'Subtle']],
        },
        { name: 'text', label: 'Label', type: 'text', value: 'Save changes' },
        { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
      ],
      html: (v) => `
        <win-button${attrs({ appearance: v.appearance !== 'standard' && v.appearance, disabled: v.disabled })}>${escape(String(v.text))}</win-button>
        <output></output>
      `,
      js: `
        let count = 0;
        document.querySelector('win-button').addEventListener('click', () => {
          count++;
          document.querySelector('output').textContent = \`Pressed \${count} \${count === 1 ? 'time' : 'times'}\`;
        });
      `,
    },
    {
      title: 'With an icon',
      html: `
        <win-button><span slot="icon" class="icon">&#xE715;</span>Email</win-button>
        <win-button appearance="accent"><span slot="icon" class="icon">&#xE74E;</span>Save</win-button>
        <win-button appearance="subtle" aria-label="Settings"><span slot="icon" class="icon">&#xE713;</span></win-button>
      `,
      css: ICON_CSS,
    },
    {
      title: 'In a form',
      html: `
        <form>
          <win-text-box name="name" header="Name" required></win-text-box>
          <div class="actions">
            <win-button type="submit" appearance="accent">Send</win-button>
            <win-button type="reset">Clear</win-button>
          </div>
          <output></output>
        </form>
      `,
      css: `
        form {
          display: grid;
          gap: 12px;
          justify-items: start;
        }
        .actions {
          display: flex;
          gap: 8px;
        }
      `,
      js: `
        const form = document.querySelector('form');
        const output = document.querySelector('output');
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          output.textContent = \`Sent: \${new FormData(form).get('name')}\`;
        });
        form.addEventListener('reset', () => (output.textContent = ''));
      `,
    },
  ],
};

const checkbox: Control = {
  id: 'checkbox',
  name: 'CheckBox',
  glyph: 0xe73a,
  summary: 'Turns an option on or off.',
  about: 'Use check boxes for choices that do not exclude each other, and for a choice that counts only once a form is sent. For a setting that takes effect at once, use a ToggleSwitch.',
  tags: ['win-checkbox'],
  keywords: 'tick option select all indeterminate',
  examples: [
    {
      title: 'A check box with two states',
      options: [{ name: 'disabled', label: 'Disabled', type: 'boolean', value: false }],
      html: (v) => `<win-checkbox checked${attrs({ disabled: v.disabled })}>Send me updates</win-checkbox>`,
    },
    {
      title: 'Three states, to select all',
      html: `
        <div class="toppings">
          <win-checkbox class="all">Select all</win-checkbox>
          <win-checkbox class="one">Cheese</win-checkbox>
          <win-checkbox class="one" checked>Mushrooms</win-checkbox>
          <win-checkbox class="one">Olives</win-checkbox>
        </div>
      `,
      css: `
        .toppings {
          display: grid;
        }
        .one {
          margin-inline-start: 24px;
        }
      `,
      js: `
        const all = document.querySelector('.all');
        const each = [...document.querySelectorAll('.one')];
        const update = () => {
          const checked = each.filter((box) => box.checked).length;
          all.checked = checked === each.length;
          all.indeterminate = checked > 0 && checked < each.length;
        };
        all.addEventListener('change', () => {
          for (const box of each) box.checked = all.checked;
        });
        for (const box of each) box.addEventListener('change', update);
        update();
      `,
    },
  ],
};

const comboBox: Control = {
  id: 'combo-box',
  name: 'ComboBox',
  glyph: 0xe8fd,
  summary: 'Picks one item from a list that opens over the box.',
  about:
    'Use a combo box when there are more than a few choices, or when space is short. With only a few choices, RadioButtons let people see them all. An editable combo box also takes a value that is not in the list: typing completes it from the items, and the textsubmitted event can check what matches none.',
  tags: ['win-combo-box', 'win-combo-box-item'],
  keywords: 'dropdown select list picker editable autocomplete',
  examples: [
    {
      title: 'A combo box with a header',
      options: [
        { name: 'header', label: 'Header', type: 'text', value: 'Color' },
        { name: 'placeholder', label: 'Placeholder', type: 'text', value: 'Pick a color' },
        { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
      ],
      html: (v) => `
        <win-combo-box${attrs({ header: v.header, placeholder: v.placeholder, disabled: v.disabled })} style="width: 200px">
          <win-combo-box-item value="blue">Blue</win-combo-box-item>
          <win-combo-box-item value="green">Green</win-combo-box-item>
          <win-combo-box-item value="red">Red</win-combo-box-item>
          <win-combo-box-item value="yellow" disabled>Yellow</win-combo-box-item>
        </win-combo-box>
        <output></output>
      `,
      js: `
        const box = document.querySelector('win-combo-box');
        box.addEventListener('change', () => {
          document.querySelector('output').textContent = \`Value: \${box.value}\`;
        });
      `,
    },
    {
      title: 'An editable combo box: pick a size, or type one from 1 to 100',
      options: [{ name: 'disabled', label: 'Disabled', type: 'boolean', value: false }],
      html: (v) => `
        <win-combo-box editable header="Font size"${attrs({ disabled: v.disabled })} style="width: 200px">
          ${[8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72]
            .map((n) => `<win-combo-box-item${n === 14 ? ' selected' : ''}>${n}</win-combo-box-item>`)
            .join('\n          ')}
        </win-combo-box>
        <p class="text">The quick brown fox jumps over the lazy dog.</p>
      `,
      css: `
        .text {
          margin: 0;
          font-size: 14px;
          overflow-wrap: anywhere;
        }
      `,
      js: `
        const box = document.querySelector('win-combo-box');
        const text = document.querySelector('.text');
        box.addEventListener('textsubmitted', (e) => {
          const size = Number(e.detail.text);
          // Not a size: keep the last one.
          if (!(size >= 1 && size <= 100)) e.preventDefault();
        });
        box.addEventListener('change', () => {
          text.style.fontSize = \`\${box.value}px\`;
        });
      `,
    },
    {
      title: 'With a selected item, opening over it',
      html: `
        <win-combo-box header="Font" style="width: 200px">
          <win-combo-box-item>Arial</win-combo-box-item>
          <win-combo-box-item>Comic Sans MS</win-combo-box-item>
          <win-combo-box-item selected>Courier New</win-combo-box-item>
          <win-combo-box-item>Segoe UI</win-combo-box-item>
          <win-combo-box-item>Times New Roman</win-combo-box-item>
        </win-combo-box>
      `,
    },
  ],
};

const slider: Control = {
  id: 'slider',
  name: 'Slider',
  glyph: 0xe9e9,
  summary: 'Picks a number from a range by dragging.',
  about: 'Use a slider for a value that people judge by its effect, such as volume or brightness. When the exact number matters, use a NumberBox.',
  tags: ['win-slider'],
  keywords: 'range volume number track thumb',
  examples: [
    {
      title: 'A slider with a range and steps',
      options: [
        { name: 'min', label: 'Minimum', type: 'number', value: 0, step: 10 },
        { name: 'max', label: 'Maximum', type: 'number', value: 100, step: 10 },
        { name: 'step', label: 'Step', type: 'number', value: 1, min: 1 },
        { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
      ],
      html: (v) => `
        <win-slider header="Volume" value="40"${attrs({
          min: v.min !== 0 && v.min,
          max: v.max !== 100 && v.max,
          step: v.step !== 1 && v.step,
          disabled: v.disabled,
        })} style="width: 240px"></win-slider>
        <output>40</output>
      `,
      js: `
        const slider = document.querySelector('win-slider');
        slider.addEventListener('input', () => {
          document.querySelector('output').textContent = slider.value;
        });
      `,
    },
    {
      title: 'With tick marks',
      options: [
        { name: 'frequency', label: 'Tick frequency', type: 'number', value: 20, min: 0, step: 5 },
        {
          name: 'placement',
          label: 'Tick placement',
          type: 'choice',
          value: 'outside',
          choices: ['none', 'inline', 'outside', 'top-left', 'bottom-right'],
        },
      ],
      html: (v) => `
        <win-slider value="60" aria-label="Zoom"${attrs({ 'tick-frequency': v.frequency, 'tick-placement': v.placement })} style="width: 240px"></win-slider>
      `,
    },
    {
      title: 'Vertical',
      html: `<win-slider orientation="vertical" value="70" aria-label="Height"></win-slider>`,
    },
  ],
};

const menu = (label: string, ...items: string[]): string => `
          <win-menu-flyout slot="flyout" label="${label}">
${items.map((i) => `            <win-menu-flyout-item>${i}</win-menu-flyout-item>`).join('\n')}
          </win-menu-flyout>`;

const ratingControl: Control = {
  id: 'rating-control',
  name: 'RatingControl',
  isNew: true,
  glyph: 0xe735,
  summary: 'Rates something with stars.',
  about:
    'Use a rating control to let people rate something, or to show how others rated it with a placeholder until they rate it themselves. Choosing the current rating again clears it.',
  tags: ['win-rating-control'],
  keywords: 'stars rate review score feedback',
  examples: [
    {
      title: 'A rating',
      options: [
        { name: 'max', label: 'Stars', type: 'number', value: 5, min: 1, max: 10 },
        { name: 'clear', label: 'Clear on choosing again', type: 'boolean', value: true },
        { name: 'readonly', label: 'Read only', type: 'boolean', value: false },
        { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
      ],
      html: (v) => `
        <win-rating-control label="Rating" value="3"${attrs({
          'max-rating': v.max !== 5 && v.max,
          'no-clear': !v.clear,
          readonly: v.readonly,
          disabled: v.disabled,
        })}></win-rating-control>
        <output>Value: 3</output>
      `,
      js: `
        const rating = document.querySelector('win-rating-control');
        rating.addEventListener('change', () => {
          document.querySelector('output').textContent = \`Value: \${rating.value}\`;
        });
      `,
    },
    {
      title: 'Others\u2019 rating as a placeholder, with a caption',
      options: [
        { name: 'placeholder', label: 'Placeholder value', type: 'number', value: 3.5, min: 0, max: 5, step: 0.5 },
        { name: 'caption', label: 'Caption', type: 'text', value: '(1,024)' },
      ],
      html: (v) => `
        <win-rating-control label="Rate this app"${attrs({ 'placeholder-value': v.placeholder, caption: v.caption })}></win-rating-control>
      `,
    },
  ],
};

const others: Control[] = [
  {
    id: 'drop-down-button',
    name: 'DropDownButton',
    glyph: 0xe70d,
    summary: 'A button that opens a menu of commands.',
    about: 'Use a drop-down button for a group of related commands. When one of them is the usual choice, use a SplitButton.',
    tags: ['win-drop-down-button'],
    keywords: 'menu chevron flyout',
    examples: [
      {
        title: 'A button with a menu',
        html: `
        <win-drop-down-button>
          Email${menu('Email', 'Send', 'Reply', 'Reply All')}
        </win-drop-down-button>
      `,
      },
    ],
  },
  {
    id: 'hyperlink-button',
    name: 'HyperlinkButton',
    glyph: 0xe71b,
    summary: 'A button that looks like a link.',
    about: 'Use a hyperlink button to go somewhere. With `href` it is a real link, so it can open in a new tab.',
    tags: ['win-hyperlink-button'],
    keywords: 'link navigate url anchor',
    examples: [
      {
        title: 'A link to another page',
        options: [{ name: 'disabled', label: 'Disabled', type: 'boolean', value: false }],
        html: (v) => `<win-hyperlink-button href="#/button"${attrs({ disabled: v.disabled })}>Go to Button</win-hyperlink-button>`,
      },
    ],
  },
  {
    id: 'radio-button',
    name: 'RadioButton',
    glyph: 0xeccb,
    summary: 'Picks one option from a few that are all in view.',
    about: 'Use radio buttons for two to seven choices that exclude each other. For more, use a ComboBox.',
    tags: ['win-radio-group', 'win-radio-button'],
    keywords: 'option choice group radiobuttons',
    examples: [
      {
        title: 'A group with a header',
        html: `
          <win-radio-group header="Size">
            <win-radio-button name="size" value="small">Small</win-radio-button>
            <win-radio-button name="size" value="medium" checked>Medium</win-radio-button>
            <win-radio-button name="size" value="large">Large</win-radio-button>
          </win-radio-group>
        `,
      },
    ],
  },
  {
    id: 'split-button',
    name: 'SplitButton',
    glyph: 0xe89f,
    summary: 'A command with a menu of related ones.',
    about: 'Use a split button when one command of a group is the usual choice: pressing the button runs it, and the arrow shows the rest.',
    tags: ['win-split-button'],
    keywords: 'menu chevron two parts',
    examples: [
      {
        title: 'Save, with other ways to save',
        html: `
        <win-split-button>
          Save${menu('Save', 'Save as', 'Save a copy')}
        </win-split-button>
      `,
      },
    ],
  },
  {
    id: 'toggle-button',
    name: 'ToggleButton',
    glyph: 0xe8fb,
    summary: 'A button that stays pressed.',
    about: 'Use a toggle button for a mode that is on or off, such as bold text. For a setting, use a ToggleSwitch.',
    tags: ['win-toggle-button'],
    keywords: 'pressed on off bold',
    examples: [
      {
        title: 'A simple toggle button',
        options: [{ name: 'disabled', label: 'Disabled', type: 'boolean', value: false }],
        html: (v) => `<win-toggle-button checked${attrs({ disabled: v.disabled })}>Bold</win-toggle-button>`,
      },
    ],
  },
  {
    id: 'toggle-split-button',
    name: 'ToggleSplitButton',
    glyph: 0xea37,
    summary: 'Turns something on or off, with a menu of ways to do it.',
    about: 'Use a toggle split button for a feature that is on or off and comes in a few kinds, such as bullets in a list. Pressing the button switches it, and the arrow shows the kinds.',
    tags: ['win-toggle-split-button'],
    keywords: 'menu chevron two parts pressed on off list bullets',
    examples: [
      {
        title: 'Bullets, with a choice of style',
        html: `
          <win-toggle-split-button aria-label="Bullets">
            <span class="icon">&#xE8FD;</span>
            <win-menu-flyout slot="flyout" label="Bullet style">
              <win-menu-flyout-item type="radio" value="disc" checked>Dots</win-menu-flyout-item>
              <win-menu-flyout-item type="radio" value="square">Squares</win-menu-flyout-item>
              <win-menu-flyout-item type="radio" value="decimal">Numbers</win-menu-flyout-item>
            </win-menu-flyout>
          </win-toggle-split-button>
          <ul>
            <li>Milk</li>
            <li>Bread</li>
            <li>Apples</li>
          </ul>
        `,
        css: `
          .icon {
            display: block;
            font: 20px/20px var(--win-font-family-icons);
          }
          ul {
            list-style: none;
          }
        `,
        js: `
          const button = document.querySelector('win-toggle-split-button');
          const list = document.querySelector('ul');
          let style = 'disc';
          const show = () => (list.style.listStyle = button.checked ? style : 'none');

          button.addEventListener('click', (e) => {
            // Choosing a style also turns the bullets on.
            if (e.target !== button && e.target.value) {
              style = e.target.value;
              button.checked = true;
            }
            show();
          });
        `,
      },
      {
        title: 'With a text, and disabled',
        options: [
          { name: 'checked', label: 'Checked', type: 'boolean', value: true },
          { name: 'disabled', label: 'Disabled', type: 'boolean', value: false },
        ],
        html: (v) => `
        <win-toggle-split-button${attrs({ checked: v.checked, disabled: v.disabled })}>
          Highlight${menu('Highlight', 'Yellow', 'Green', 'Blue')}
        </win-toggle-split-button>
      `,
      },
    ],
  },
  {
    id: 'toggle-switch',
    name: 'ToggleSwitch',
    glyph: 0xec12,
    summary: 'Turns a setting on or off, like a light switch.',
    about: 'Use a toggle switch for a setting that takes effect at once. In a form that has to be sent, use a CheckBox.',
    tags: ['win-toggle-switch'],
    keywords: 'setting on off',
    examples: [
      {
        title: 'With a header and its own words',
        options: [{ name: 'disabled', label: 'Disabled', type: 'boolean', value: false }],
        html: (v) =>
          `<win-toggle-switch header="Focus" on-content="Notifications are paused" off-content="Notifications come in"${attrs({ disabled: v.disabled })}></win-toggle-switch>`,
      },
    ],
  },
];

export const basicInput: Category = {
  id: 'basic-input',
  name: 'Basic input',
  glyph: 0xe73a,
  controls: [button, checkbox, comboBox, ratingControl, slider, ...others].sort((a, b) => a.name.localeCompare(b.name)),
};
