import { icons } from './icons.js';
import type { Category, Control } from './types.js';

/** What a WinUI app is made of besides its controls. */

const color: Control = {
  id: 'color',
  name: 'Color',
  glyph: 0xe790,
  summary: 'Every theme color of WinUI, for light, dark and high contrast.',
  about:
    'These are the brushes of a WinUI app under the same names: `TextFillColorPrimaryBrush` is `--win-text-fill-color-primary`. Each follows the theme, high contrast and the accent color by itself.',
  tags: [],
  keywords: 'theme resource brush palette accent light dark high contrast',
  isNew: true,
  resources: ['color/text', 'color/fill', 'color/background', 'color/stroke', 'color/status', 'color/accent'],
  examples: [
    {
      title: 'A panel of your own',
      html: `
        <section class="panel">
          <h3>Storage</h3>
          <p>84 GB of 256 GB used</p>
          <p class="warning">Your backup is two weeks old</p>
        </section>
      `,
      css: `
        .panel {
          padding: 16px;
          border: 1px solid var(--win-card-stroke-color-default);
          border-radius: var(--win-corner-radius-overlay);
          background: var(--win-card-background-fill-color-default) padding-box;
        }
        .panel h3 {
          margin: 0;
          font: var(--win-type-body-strong);
          color: var(--win-text-fill-color-primary);
        }
        .panel p {
          margin: 4px 0 0;
          color: var(--win-text-fill-color-secondary);
        }
        .panel .warning {
          color: var(--win-system-fill-color-caution);
        }
      `,
    },
    {
      title: 'A theme and an accent color for a part of the page',
      html: `
        <div class="part" data-win-theme="light">Always light <win-button appearance="accent">Accent</win-button></div>
        <div class="part" data-win-theme="dark">Always dark <win-button appearance="accent">Accent</win-button></div>
        <div class="part" data-win-theme="dark" data-win-scope>Its own accent <win-button appearance="accent">Accent</win-button></div>
      `,
      css: `
        .part {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          border-radius: var(--win-corner-radius-overlay);
          background: var(--win-solid-background-fill-color-base);
          color: var(--win-text-fill-color-primary);
        }
        .part[data-win-scope] {
          /* What applyAccent('#107c10', { target }) of @winonweb/tokens/accent sets */
          --win-accent-light-3: #b8e6b4;
          --win-accent-light-2: #76c171;
          --win-accent-light-1: #279a25;
          --win-accent-base: #107c10;
          --win-accent-dark-1: #006d02;
          --win-accent-dark-2: #004801;
          --win-accent-dark-3: #002900;
        }
      `,
    },
  ],
};

const borders: Control = {
  id: 'borders',
  name: 'Borders',
  glyph: 0xec12,
  summary: "WinUI's border brushes, with the edge that makes a control look raised.",
  about:
    'The border of a WinUI control has another color on one edge, from a gradient brush. One CSS color cannot do that, so each of these brushes is a class. It sets the border only: the fill and the corners stay yours.',
  tags: [],
  keywords: 'brush elevation stroke outline ControlElevationBorderBrush gradient divider card',
  isNew: true,
  resources: ['color/elevation-border', 'shape/stroke-width'],
  examples: [
    {
      title: 'ControlElevationBorderBrush: a raised control',
      html: `<div class="raised win-control-elevation-border">A control of your own</div>`,
      css: `
        .raised {
          padding: 12px 16px;
          border-radius: var(--win-corner-radius-control);
          background-color: var(--win-control-fill-color-default);
        }
      `,
    },
    {
      title: 'AccentControlElevationBorderBrush: on an accent fill',
      html: `<div class="raised win-accent-control-elevation-border">Selected</div>`,
      css: `
        .raised {
          padding: 12px 16px;
          border-radius: var(--win-corner-radius-control);
          background-color: var(--win-accent-fill-color-default);
          color: var(--win-text-on-accent-fill-color-primary);
        }
      `,
    },
    {
      title: 'TextControlElevationBorderBrush: a text field, with an accent edge while it has the focus',
      html: `<textarea class="field win-text-control-elevation-border" rows="3" aria-label="Notes" placeholder="Click here to see the edge"></textarea>`,
      css: `
        .field {
          width: 280px;
          padding: 5px 10px;
          border-radius: var(--win-corner-radius-control);
          background-color: var(--win-control-fill-color-default);
          color: var(--win-text-fill-color-primary);
          font: var(--win-type-body);
        }
        .field::placeholder {
          color: var(--win-text-fill-color-secondary);
          opacity: 1;
        }
        .field:focus {
          background-color: var(--win-control-fill-color-input-active);
        }
      `,
    },
    {
      title: 'CircleElevationBorderBrush: a round one',
      html: `<div class="round win-circle-elevation-border win-body-strong">AK</div>`,
      css: `
        .round {
          display: grid;
          place-items: center;
          width: 48px;
          height: 48px;
          background-color: var(--win-control-solid-fill-color-default);
        }
      `,
    },
    {
      title: 'Lines of one color',
      html: `
        <div class="line card-line">Card</div>
        <div class="line flyout-line">Flyout</div>
        <div class="line dialog-line">Dialog</div>
        <hr class="win-divider">
      `,
      css: `
        .line {
          padding: 12px 16px;
          border: 1px solid;
          border-radius: var(--win-corner-radius-overlay);
        }
        .card-line { border-color: var(--win-card-stroke-color-default); }
        .flyout-line { border-color: var(--win-surface-stroke-color-flyout); }
        .dialog-line { border-color: var(--win-surface-stroke-color-default); }
        .win-divider { flex-basis: 100%; }
      `,
    },
  ],
};

const RAMP: Array<[name: string, text: string]> = [
  ['caption', 'Caption'],
  ['body', 'Body'],
  ['body-strong', 'Body strong'],
  ['body-large', 'Body large'],
  ['body-large-strong', 'Body large strong'],
  ['subtitle', 'Subtitle'],
  ['title', 'Title'],
  ['title-large', 'Title large'],
  ['display', 'Display'],
];

const typography: Control = {
  id: 'typography',
  name: 'Typography',
  glyph: 0xe8d2,
  summary: "WinUI's nine text styles, as classes and as values for font.",
  about:
    'A text style sets the size, the line height, the weight and the cut of Segoe UI Variable made for that size. Without Segoe, as on a Mac or a phone, the text is in the font of the system.',
  tags: [],
  keywords: 'font text TextBlock style heading ramp BodyTextBlockStyle',
  isNew: true,
  resources: ['font/style', 'font/family', 'font/size', 'font/line-height', 'font/weight'],
  examples: [
    {
      title: 'The type ramp',
      html: `
        <div class="ramp">
${RAMP.map(([name, text]) => `          <p class="win-${name}">${text}</p>`).join('\n')}
        </div>
      `,
    },
    {
      title: 'The same in your own CSS, with the colors of text',
      html: `
        <article>
          <h3>Updates are ready</h3>
          <p>Restart to finish. It takes about two minutes.</p>
          <p class="note">Last checked today at 9:12</p>
        </article>
      `,
      css: `
        article > * {
          margin: 0;
        }
        h3 {
          font: var(--win-type-subtitle);
        }
        .note {
          font: var(--win-type-caption);
          color: var(--win-text-fill-color-secondary);
        }
      `,
    },
  ],
};

const materials: Control = {
  id: 'materials',
  name: 'Materials',
  glyph: 0xe7c4,
  summary: 'The surfaces of a window: Mica, the content layer, cards, acrylic and smoke.',
  about:
    'A WinUI window is Mica, with the page on a layer over it and cards on the page. Menus and flyouts are acrylic. A web page cannot see the desktop, so Mica is the solid color that WinUI uses where it has none.',
  tags: [],
  keywords: 'mica acrylic layer card smoke surface background backdrop blur',
  isNew: true,
  resources: ['material/mica', 'material/acrylic'],
  examples: [
    {
      title: 'Mica, a layer and a card',
      html: `
        <div class="window win-mica">
          <div class="content win-layer">
            <div class="item win-card">A card on the layer, on Mica</div>
          </div>
        </div>
      `,
      css: `
        .window {
          width: 100%;
          padding: 24px 0 0 48px;
          border: 1px solid var(--win-surface-stroke-color-default);
          border-radius: var(--win-corner-radius-overlay);
          overflow: hidden;
        }
        .content {
          padding: 24px;
          border-width: 1px 0 0 1px;
          border-start-start-radius: var(--win-corner-radius-overlay);
        }
        .item {
          padding: 16px;
        }
      `,
    },
    {
      title: 'Acrylic over a picture',
      html: `
        <div class="picture">
          <div class="pane win-acrylic">Acrylic</div>
        </div>
      `,
      css: `
        .picture {
          display: grid;
          place-items: center;
          width: 100%;
          height: 160px;
          border-radius: var(--win-corner-radius-overlay);
          background: repeating-linear-gradient(45deg, var(--win-accent-light-2) 0 24px, var(--win-accent-dark-1) 24px 48px);
        }
        .pane {
          padding: 24px 48px;
          border-radius: var(--win-corner-radius-overlay);
          box-shadow: var(--win-elevation-flyout);
        }
      `,
    },
  ],
};

const corners: Control = {
  id: 'corners-and-shadows',
  name: 'Corners and shadows',
  glyph: 0xe8a1,
  summary: 'How round things are, how high they float, and the focus ring.',
  about:
    'Controls have corners of 4px, and what floats or holds others has 8px. The higher something is, the softer its shadow. WinUI computes its shadows, and these come close: the one of flyouts is fitted to a real one.',
  tags: [],
  keywords: 'radius rounded elevation shadow depth focus ring CornerRadius ThemeShadow',
  isNew: true,
  resources: ['shape/corner-radius', 'elevation', 'color/shadow', 'shape/focus'],
  examples: [
    {
      title: 'Shadows, from a card to a dialog',
      html: `
        <div class="box" style="box-shadow: var(--win-elevation-card)">Card</div>
        <div class="box" style="box-shadow: var(--win-elevation-tooltip)">ToolTip</div>
        <div class="box" style="box-shadow: var(--win-elevation-flyout)">Flyout</div>
        <div class="box" style="box-shadow: var(--win-elevation-dialog)">Dialog</div>
      `,
      css: `
        .box {
          display: grid;
          place-items: center;
          width: 120px;
          height: 80px;
          margin: 12px;
          border-radius: var(--win-corner-radius-overlay);
          background: var(--win-control-solid-fill-color-default);
        }
      `,
    },
    {
      title: "WinUI's focus ring on something of your own",
      html: `<a class="tile win-focus-ring" href="#/corners-and-shadows">Press Tab until you are here</a>`,
      css: `
        .tile {
          padding: 16px;
          border-radius: var(--win-corner-radius-control);
          background: var(--win-card-background-fill-color-default);
        }
      `,
    },
  ],
};

const spacing: Control = {
  id: 'spacing',
  name: 'Spacing',
  glyph: 0xe9e9,
  summary: 'The steps between things, and the sizes that controls share.',
  about:
    'WinUI lays things out in steps of 4px. Usual are 8 between controls that belong together, 12 between a control and its label, 16 inside a card, and 24 or 36 at the edges of a page.',
  tags: [],
  keywords: 'margin padding gap grid layout size height',
  isNew: true,
  resources: ['space', 'control'],
  examples: [
    {
      title: 'A form',
      html: `
        <div class="form">
          <win-text-box header="Name"></win-text-box>
          <win-text-box header="Email"></win-text-box>
          <div class="buttons">
            <win-button appearance="accent">Save</win-button>
            <win-button>Cancel</win-button>
          </div>
        </div>
      `,
      css: `
        .form {
          display: grid;
          gap: var(--win-space-16);
          width: 280px;
        }
        .buttons {
          display: flex;
          gap: var(--win-space-8);
        }
      `,
    },
  ],
};

const motion: Control = {
  id: 'motion',
  name: 'Motion',
  glyph: 0xe768,
  summary: "WinUI's page transitions, and its durations and easings for your own.",
  about:
    'What comes in slows down, and what goes speeds up. For people who ask their system for less motion, the durations are 0, so what uses them stops moving too. Pages change the way WinUI navigates with pageTransition() of @winonweb/tokens/motion. The items of a ListView move by themselves when others are added or removed.',
  tags: [],
  keywords: 'animation transition duration easing KeySpline page navigate Frame slide drill entrance NavigationTransitionInfo',
  isNew: true,
  resources: ['motion/duration', 'motion/easing'],
  examples: [
    {
      title: 'From page to page',
      options: [
        {
          name: 'transition',
          label: 'Transition',
          type: 'choice',
          value: 'entrance',
          choices: [
            ['entrance', 'Entrance'],
            ['drill-in', 'Drill in'],
            ['from-right', 'Slide from right'],
            ['from-left', 'Slide from left'],
            ['from-bottom', 'Slide from bottom'],
            ['none', 'None'],
          ],
        },
      ],
      html: (v) => `
        <div class="app">
          <div class="buttons">
            <win-button id="back" disabled>Back</win-button>
            <win-button id="next" appearance="accent">Next page</win-button>
          </div>
          <div class="view" data-transition="${v.transition}">
            <div class="page-body"><h3>Page 1</h3><p>The first page.</p></div>
          </div>
        </div>
      `,
      css: `
        .app {
          width: min(420px, 100%);
        }
        .buttons {
          display: flex;
          gap: 8px;
          margin-bottom: 12px;
        }
        /* The page moves behind the edge of what it is in. */
        .view {
          overflow: clip;
          height: 220px;
          border: 1px solid var(--win-card-stroke-color-default);
          border-radius: var(--win-corner-radius-overlay);
          background: var(--win-layer-fill-color-default);
        }
        .page-body {
          box-sizing: border-box;
          height: 100%;
          padding: 24px;
        }
        h3 {
          margin: 0 0 8px;
          font: var(--win-type-subtitle);
        }
        p {
          margin: 0;
        }
      `,
      js: `
        import { pageTransition } from '@winonweb/tokens/motion';

        const view = document.querySelector('.view');
        const page = document.querySelector('.page-body');
        const back = document.querySelector('#back');
        const names = ['first', 'second', 'third', 'fourth'];
        const visited = [];

        function show(number) {
          page.querySelector('h3').textContent = 'Page ' + number;
          page.querySelector('p').textContent = 'The ' + (names[number - 1] ?? 'next') + ' page.';
          back.disabled = number === 1;
        }

        document.querySelector('#next').addEventListener('click', () => {
          const transition = view.dataset.transition;
          visited.push(transition);
          const number = visited.length + 1;
          pageTransition(page, () => show(number), { transition });
        });

        // Back is the same transition, the other way.
        back.addEventListener('click', () => {
          const transition = visited.pop();
          const number = visited.length + 1;
          pageTransition(page, () => show(number), { transition, back: true });
        });
      `,
    },
    {
      title: 'A move',
      options: [
        {
          name: 'duration',
          label: 'Duration',
          type: 'choice',
          value: 'normal',
          choices: ['faster', 'fast', 'normal', 'slow', 'slower'],
        },
      ],
      html: (v) => `
        <win-button>Move</win-button>
        <div class="track"><div class="dot" style="transition-duration: var(--win-duration-${v.duration})"></div></div>
      `,
      css: `
        .track {
          width: 240px;
        }
        .dot {
          width: 32px;
          height: 32px;
          border-radius: var(--win-corner-radius-control);
          background: var(--win-accent-fill-color-default);
          transition: translate var(--win-easing-fast-out-slow-in);
        }
        .dot.moved {
          translate: 208px;
        }
      `,
      js: `
        document.querySelector('win-button').addEventListener('click', () => {
          document.querySelector('.dot').classList.toggle('moved');
        });
      `,
    },
  ],
};

const iconography: Control = {
  id: 'icons',
  name: 'Icons',
  glyph: 0xe734,
  summary: `${icons.length} icons that show on every system, with the names they have in Windows.`,
  about:
    'Icons are characters of Segoe Fluent Icons, which only Windows has. Elsewhere these come from a small font of ours, with the shapes of Fluent UI System Icons. On Windows you can use any other Segoe icon as well; for other systems, give those as SVG.',
  tags: [],
  keywords: 'glyph symbol segoe fluent FontIcon SymbolIcon',
  isNew: true,
  icons: true,
  examples: [
    {
      title: 'In a control, and on its own',
      html: `
        <win-button><span slot="icon" class="icon">&#xE74E;</span>Save</win-button>
        <span class="icon" role="img" aria-label="Home">&#xE80F;</span>
      `,
      css: `
        .icon {
          font-family: var(--win-font-family-icons);
        }
        .icon[role] {
          font-size: 20px;
        }
      `,
    },
  ],
};

const restyling: Control = {
  id: 'restyling',
  name: 'Restyling controls',
  glyph: 0xe70f,
  summary: "WinUI's lightweight styling: other colors for one control, a part of the page or the whole app.",
  about:
    'Each brush of a control has the name it has in WinUI: `ButtonBackgroundPointerOver` is `--win-button-background-pointer-over`. As in WinUI, each state has its own, so set those for the pointer and for pressed too. High contrast keeps the colors of the system.',
  tags: [],
  keywords: 'lightweight styling theme override customize color resource ButtonBackground brush',
  isNew: true,
  restylable: true,
  examples: [
    {
      title: 'One button',
      html: `<win-button class="danger">Delete</win-button>`,
      css: `
        .danger {
          --win-button-foreground: var(--win-system-fill-color-critical);
          --win-button-background-pointer-over: var(--win-system-fill-color-critical-background);
          --win-button-foreground-pointer-over: var(--win-system-fill-color-critical);
          --win-button-background-pressed: var(--win-system-fill-color-critical-background);
          --win-button-foreground-pressed: var(--win-system-fill-color-critical);
        }
      `,
    },
    {
      title: 'All text boxes in a part of the page',
      html: `
        <div class="search">
          <win-text-box placeholder="From"></win-text-box>
          <win-text-box placeholder="To"></win-text-box>
        </div>
      `,
      css: `
        .search {
          display: flex;
          gap: 8px;
          --win-text-control-background: transparent;
          --win-text-control-background-pointer-over: var(--win-subtle-fill-color-secondary);
          --win-text-control-border-brush-focused: light-dark(#8764b8, #b4a0e5);
        }
      `,
    },
    {
      title: 'Another accent for what is on',
      html: `
        <div class="green">
          <win-checkbox checked>Mail</win-checkbox>
          <win-toggle-switch checked></win-toggle-switch>
          <win-slider value="60" aria-label="Volume"></win-slider>
        </div>
      `,
      css: `
        .green {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 24px;
          --green: light-dark(#0f7b0f, #6ccb5f);
          --green-hover: light-dark(#2b8a2b, #62b856);
          --win-check-box-check-background-fill-checked: var(--green);
          --win-check-box-check-background-stroke-checked: var(--green);
          --win-check-box-check-background-fill-checked-pointer-over: var(--green-hover);
          --win-check-box-check-background-stroke-checked-pointer-over: var(--green-hover);
          --win-check-box-check-background-fill-checked-pressed: var(--green-hover);
          --win-check-box-check-background-stroke-checked-pressed: var(--green-hover);
          --win-toggle-switch-fill-on: var(--green);
          --win-toggle-switch-fill-on-pointer-over: var(--green-hover);
          --win-toggle-switch-fill-on-pressed: var(--green-hover);
          --win-slider-track-value-fill: var(--green);
          --win-slider-track-value-fill-pointer-over: var(--green);
          --win-slider-track-value-fill-pressed: var(--green);
          --win-slider-thumb-background: var(--green);
          --win-slider-thumb-background-pointer-over: var(--green-hover);
          --win-slider-thumb-background-pressed: var(--green-hover);
        }
      `,
    },
    {
      title: 'The navigation of an app',
      html: `
        <win-navigation-view class="app" pane-display-mode="left" open-pane-length="200" back-button="collapsed" no-settings no-pane-toggle>
          <win-navigation-view-item slot="menu" icon="&#xE80F;" selected>Home</win-navigation-view-item>
          <win-navigation-view-item slot="menu" icon="&#xE715;">Mail</win-navigation-view-item>
          <p>The page</p>
        </win-navigation-view>
      `,
      css: `
        .app {
          width: 100%;
          height: 220px;
          --win-navigation-view-expanded-pane-background: light-dark(#e8f1fa, #14283a);
          --win-navigation-view-content-background: var(--win-solid-background-fill-color-quarternary);
          --win-navigation-view-item-background-selected: light-dark(#cfe4f7, #1f4260);
          --win-navigation-view-item-background-selected-pointer-over: light-dark(#c2dcf4, #26506f);
        }
        .app p {
          margin: 16px;
        }
      `,
    },
  ],
};

export const design: Category = {
  id: 'design',
  name: 'Design',
  glyph: 0xe771,
  controls: [color, borders, typography, materials, corners, spacing, motion, iconography, restyling],
};
