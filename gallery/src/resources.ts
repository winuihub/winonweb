import api from 'virtual:api';
import { cssNames, dark, light, meta, winui, type TokenName } from '@winonweb/tokens';
import { html, LitElement, nothing, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

/** A token, with the WinUI theme resource that it stands for. */
export interface Resource {
  /** `--win-card-stroke-color-default` */
  css: string;
  /** `CardStrokeColorDefaultBrush`, or empty where WinUI has no resource for it. */
  winui: string;
  /** Its group in the tokens: `color/stroke`. */
  group: string;
  type: string;
  text: string;
  /** Its value, or one for light and one for dark. */
  values: string[];
  /** For a color without a value until an app gives it one: what shows till then. */
  look?: string;
}

/** The groups that the pages show, in this order, with the titles they have there. */
const GROUPS: Record<string, string> = {
  'color/text': 'Text',
  'color/fill': 'Fills',
  'color/background': 'Backgrounds',
  'color/stroke': 'Strokes',
  'color/status': 'Status',
  'color/accent': 'Accent color',
  'color/elevation-border': 'Elevation borders',
  'material/mica': 'Mica',
  'material/acrylic': 'Acrylic',
  'font/style': 'Text styles',
  'font/family': 'Fonts',
  'font/size': 'Sizes',
  'font/line-height': 'Line heights',
  'font/weight': 'Weights',
  'shape/corner-radius': 'Corners',
  elevation: 'Shadows',
  'color/shadow': 'Colors of the shadows',
  'shape/stroke-width': 'Widths of lines',
  'shape/focus': 'Focus',
  space: 'Space',
  control: 'Sizes in controls',
  'motion/duration': 'Durations',
  'motion/easing': 'Easings',
  'control/brush': 'Brushes of controls',
};

/** The name to write in XAML. A color has a brush, but for the accent's steps and one that is clear. */
function xamlName(key: TokenName): string {
  const name = winui[key] ?? '';
  // Not resources: a part of a brush, a property of every element, and controls with that shadow.
  if (!name || /\.|^FocusVisual|^(ToolTip|Flyout|ContentDialog)$/.test(name)) return '';
  const plain = name.endsWith('Brush') || name.startsWith('SystemAccentColor') || name === 'SolidBackgroundFillColorTransparent';
  return meta[key].type === 'color' && !plain ? `${name}Brush` : name;
}

/** A text style without its fonts, and of a list of fonts the one that WinUI has. The first ones are other names for it. */
const short = (type: string, value: string): string => {
  if (type === 'typography') return value.split(' "')[0];
  if (type === 'fontFamily') return value.split(', ').find((f) => !f.includes('WinOnWeb'))!.replaceAll('"', '');
  return value;
};

export const resources: Resource[] = (Object.keys(meta) as TokenName[])
  .filter((key) => meta[key].group in GROUPS)
  .map((key) => {
    const { group, type, description = '' } = meta[key];
    const values = [short(type, light[key]), short(type, dark[key])];
    return {
      css: cssNames[key],
      winui: xamlName(key),
      group,
      type,
      // The accent's steps and the text styles say only what their names do.
      text: /^Accent palette|^CSS `font`/.test(description) ? '' : description,
      values: values[0] === values[1] ? values.slice(1) : values,
    };
  });

/** The names that a control can be restyled by. */
export const brushesOf = (tag: string): Resource[] =>
  api[tag].brushes.map(({ css, winui, value }) => ({
    css,
    winui,
    group: 'control/brush',
    type: 'color',
    text: '',
    // The token alone. A border's default is a gradient, of which this is the color on most edges.
    values: [value.replace(/^var\(([\w-]+)\)$/, '$1').replace(/-(top|bottom)$/, '')],
    look: value,
  }));

const all: Resource[] = [...resources, ...new Map(Object.keys(api).flatMap(brushesOf).map((r) => [r.css, r])).values()];

/** What the names start with, in WinUI as here. */
const FAMILIES = [
  'button', 'accent-button', 'subtle-button', 'toggle-button', 'hyperlink-button', 'drop-down-button', 'split-button',
  'text-control', 'number-box', 'auto-suggest-box', 'navigation-view', 'top-navigation-view', 'check-box', 'radio-button',
  'radio-buttons', 'toggle-switch', 'slider', 'combo-box', 'combo-box-item', 'rating-control', 'list-view-item',
  'list-view-header-item', 'grid-view-item', 'grid-view-header-item', 'tree-view-item', 'tabular-surface', 'resize-gripper', 'sort-indicator', 'calendar-view', 'calendar-date-picker', 'date-picker', 'time-picker', 'looping-selector',
  'date-time-picker-flyout-button', 'flyout', 'menu-bar', 'menu-bar-item', 'menu-flyout', 'menu-flyout-item', 'menu-flyout-sub-item', 'menu-flyout-separator',
  'tool-tip', 'teaching-tip', 'content-dialog', 'info-bar', 'info-badge', 'progress-bar', 'progress-ring', 'expander',
  'breadcrumb-bar', 'selector-bar-item', 'tab-view', 'command-bar', 'title-bar', 'app-bar-button', 'app-bar-toggle-button',
  'app-bar-separator', 'sizer-base', 'segmented', 'segmented-item', 'segmented-pill', 'pivot-item', 'button-item', 'settings-card',
];
/** The longest that fits: `--win-button-item-background` is no name of `button`. */
const familyOf = (css: string): string | undefined =>
  FAMILIES.filter((f) => css.startsWith(`--win-${f}-`)).sort((a, b) => b.length - a.length)[0];

/** The controls with such names, and the families of names that each has. */
export const restylable = Object.keys(api)
  .filter((tag) => api[tag].brushes.length)
  .sort()
  .map((tag) => {
    const used = new Set(api[tag].brushes.map((b) => familyOf(b.css)));
    return { tag, families: FAMILIES.filter((f) => used.has(f)) };
  });

/** As it may be typed or pasted: `var(--win-x)`, `{ThemeResource XBrush}`, or a part of either. */
const bare = (text: string): string =>
  text
    .toLowerCase()
    .replace(/^\{(theme|static)resource\s*|^var\(|[)}\s;-]/g, '')
    .replace(/brush$/, '');

export function searchResources(query: string): Resource[] {
  const wanted = bare(query);
  return wanted.length < 3 ? [] : all.filter((r) => [r.css, r.winui].some((name) => bare(name).includes(wanted)));
}

/** What a color is seen on: text and lines for an accent fill need one. */
const backdrop = (value: string): string => {
  if (/on-accent-|accent-control-elevation/.test(value) && !/layer/.test(value)) return 'var(--win-accent-fill-color-default)';
  if (/inverse/.test(value)) return 'var(--win-text-fill-color-primary)';
  return 'var(--win-solid-background-fill-color-base)';
};

function preview({ css, group, type, look }: Resource): TemplateResult | typeof nothing {
  const value = look ?? `var(${css})`;
  if (type === 'color') {
    const swatch = (theme: string) => html`<span class="swatch" data-win-theme=${theme} style="background-color: ${backdrop(value)}">
      ${group === 'color/text' || (look && /foreground/.test(css) && !/separator|indicator|progress-/.test(css))
        ? html`<span style="color: ${value}">Aa</span>`
        : group === 'color/stroke' || group === 'color/elevation-border' || (look && /border-brush|stroke/.test(css))
          ? html`<span class="line" style="border-color: ${value}"></span>`
          : html`<span class="fill" style="background-color: ${value}"></span>`}
    </span>`;
    return html`${swatch('light')}${swatch('dark')}`;
  }
  if (type === 'shadow') {
    return html`${['light', 'dark'].map(
      (theme) => html`<span class="swatch" data-win-theme=${theme} style="background-color: ${backdrop(value)}"
        ><span class="box" style="box-shadow: ${value}"></span
      ></span>`,
    )}`;
  }
  if (group === 'shape/corner-radius') return html`<span class="corner" style="border-start-start-radius: ${value}"></span>`;
  if (group === 'space') return html`<span class="bar" style="width: ${value}"></span>`;
  if (group === 'font/style') return html`<span class="type" style="font: ${value}; font-size: min(28px, var(${css.replace('type', 'font-size').replace('-strong', '')})); line-height: 32px">Aa</span>`;
  if (group === 'font/family') return html`<span class="type" style="font: 20px/32px ${value}">${css.endsWith('icons') ? '\uE80F' : 'Aa'}</span>`;
  return nothing;
}

/**
 * A list of theme resources, each with its look in light and dark, its two names, and buttons that copy it
 * for CSS and for XAML.
 */
export class GalleryResources extends LitElement {
  static override properties = {
    items: { attribute: false },
    filter: { type: Boolean },
    _query: { state: true },
    _copied: { state: true },
  };

  declare items: Resource[];
  /** Whether it has a box to find one by name. */
  declare filter: boolean;
  declare private _query: string;
  declare private _copied: string;

  constructor() {
    super();
    this.items = [];
    this.filter = false;
    this._query = '';
    this._copied = '';
  }

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  override render(): TemplateResult {
    const wanted = bare(this._query);
    const shown = this.items.filter((r) => [r.css, r.winui].some((name) => bare(name).includes(wanted)));
    const groups = Object.keys(GROUPS).filter((group) => shown.some((r) => r.group === group));
    return html`
      ${this.filter
        ? html`<win-text-box
              class="resource-filter"
              placeholder="Filter by CSS or WinUI name"
              aria-label="Filter by CSS or WinUI name"
              @input=${(e: Event) => (this._query = (e.target as HTMLInputElement).value)}
            ></win-text-box>
            <p class="resource-count" role="status">${this._query ? `${shown.length} of ${this.items.length}` : ''}</p>`
        : nothing}
      ${groups.map(
        (group) => html`
          ${this.items.every((r) => r.look) ? nothing : html`<h3>${GROUPS[group]}</h3>`}
          <ul class="resources">
            ${repeat(
              shown.filter((r) => r.group === group),
              (r) => r.css,
              (r) => this.#row(r),
            )}
          </ul>
        `,
      )}
    `;
  }

  #row(r: Resource): TemplateResult {
    const look = preview(r);
    return html`<li>
      ${look === nothing ? nothing : html`<span class="look" aria-hidden="true">${look}</span>`}
      <span class="names">
        <code class="api-name">${r.css}</code>
        ${r.winui ? html`<span class="api-note">${r.winui}</span>` : nothing}
        ${r.text ? html`<span class="api-note">${r.text.replaceAll('`', '')}</span>` : nothing}
      </span>
      <span class="values">${r.values.map((v) => html`<code>${v}</code>`)}</span>
      <span class="copies">
        ${r.look
          ? html`${this.#copy('CSS', r.css)} ${this.#copy('XAML', r.winui)}` /* names to give a value, not to read one */
          : html`${this.#copy('CSS', `var(${r.css})`)} ${r.winui ? this.#copy('XAML', `{${r.winui.endsWith('Style') ? 'Static' : 'Theme'}Resource ${r.winui}}`) : nothing}`}
      </span>
    </li>`;
  }

  #copy(label: string, text: string): TemplateResult {
    const copied = this._copied === text;
    return html`<win-button
      appearance="subtle"
      aria-label=${copied ? 'Copied' : `${label}: copy ${text}`}
      @click=${async () => {
        await navigator.clipboard.writeText(text);
        this._copied = text;
        setTimeout(() => this._copied === text && (this._copied = ''), 1500);
      }}
      >${copied ? 'Copied' : label}</win-button
    >`;
  }
}

customElements.define('gallery-resources', GalleryResources);
