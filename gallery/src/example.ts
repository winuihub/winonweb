import { pageTransition } from '@winonweb/tokens/motion';
import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { dedent, highlight, type Language } from './code.js';
import { patch } from './patch.js';
import { glyph, type Example, type Option, type Value } from './types.js';

let count = 0;

/**
 * An example: the live control, its options, and the code under it, as the WinUI Gallery's
 * ControlExample. It has no shadow root, so that the examples are in the page like anyone's.
 */
export class GalleryExample extends LitElement {
  static override properties = {
    example: { attribute: false },
    theme: { type: String },
    _values: { state: true },
    _language: { state: true },
    _copied: { state: true },
  };

  declare example: Example;
  /** `light` or `dark`; empty for the page's own theme. */
  declare theme: string;
  declare private _values: Record<string, Value>;
  declare private _language: Language;
  declare private _copied: boolean;

  #id = `example-${++count}`;
  /** The markup on show, before anyone used it. */
  #shown: DocumentFragment | null = null;

  constructor() {
    super();
    this.theme = '';
    this._values = {};
    this._language = 'HTML';
    this._copied = false;
  }

  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!changed.has('example')) return;
    this._values = Object.fromEntries((this.example.options ?? []).map((o) => [o.name, o.value]));
    this._language = 'HTML';
    this.#shown = null;
  }

  get #html(): string {
    const { html: markup } = this.example;
    return dedent(typeof markup === 'string' ? markup : markup(this._values));
  }

  get #sources(): Partial<Record<Language, string>> {
    const { css, js } = this.example;
    return { HTML: this.#html, ...(css && { CSS: dedent(css) }), ...(js && { JavaScript: dedent(js) }) };
  }

  override render(): TemplateResult {
    const { title, options, css } = this.example;
    const sources = this.#sources;
    const languages = Object.keys(sources) as Language[];
    return html`
      <h2 class="example-title">${title}</h2>
      <div class="example-frame" data-win-theme=${this.theme || nothing}>
        <div class="example-stage">
          ${css ? unsafeHTML(`<style>#${this.#id} { ${css} }</style>`) : nothing}
          <div class="sample" id=${this.#id}></div>
        </div>
        ${options?.length
          ? html`<div class="example-options" role="group" aria-label="Options">${options.map((o) => this.#renderOption(o))}</div>`
          : nothing}
      </div>
      <win-expander class="example-source" header="Source code" horizontal-content-alignment="stretch">
        <div class="source-bar">
          ${languages.length > 1
            ? html`<win-selector-bar
                aria-label="Language"
                selected-index="0"
                @selectionchanged=${(e: CustomEvent) => (this._language = e.detail.item?.value ?? 'HTML')}
                >${languages.map((l) => html`<win-selector-bar-item value=${l}>${l}</win-selector-bar-item>`)}</win-selector-bar
              >`
            : html`<span class="source-language">${languages[0]}</span>`}
          <win-button appearance="subtle" aria-label=${this._copied ? 'Copied' : 'Copy code'} @click=${this.#copy}
            ><span slot="icon" class="glyph">${glyph(this._copied ? 0xe73e : 0xe8c8)}</span></win-button
          >
        </div>
        <pre class="source-code" tabindex="0" role="group" aria-label="${this._language} code"><code>${unsafeHTML(
          highlight(sources[this._language] ?? '', this._language),
        )}</code></pre>
      </win-expander>
    `;
  }

  #renderOption(option: Option): TemplateResult {
    const { name, label } = option;
    const set = (value: Value) => (this._values = { ...this._values, [name]: value });
    switch (option.type) {
      case 'boolean':
        return html`<win-checkbox ?checked=${option.value} @change=${(e: Event) => set((e.target as HTMLInputElement).checked)}
          >${label}</win-checkbox
        >`;
      case 'choice':
        return html`<win-combo-box header=${label} @change=${(e: Event) => set((e.target as HTMLSelectElement).value)}>
          ${option.choices.map((c) => {
            const [value, text] = typeof c === 'string' ? [c, c] : c;
            return html`<win-combo-box-item value=${value} ?selected=${value === option.value}>${text}</win-combo-box-item>`;
          })}
        </win-combo-box>`;
      case 'number':
        return html`<win-number-box
          header=${label}
          value=${option.value}
          min=${option.min ?? nothing}
          max=${option.max ?? nothing}
          step=${option.step ?? nothing}
          spin-buttons="inline"
          @change=${(e: Event) => {
            const value = Number((e.target as HTMLInputElement).value);
            if (!Number.isNaN(value)) set(value);
          }}
        ></win-number-box>`;
      case 'text':
        return html`<win-text-box
          header=${label}
          value=${option.value}
          @input=${(e: Event) => set((e.target as HTMLInputElement).value)}
        ></win-text-box>`;
    }
  }

  protected override updated(): void {
    const template = document.createElement('template');
    template.innerHTML = this.#html;
    const next = template.content;
    const before = this.#shown;
    const stage = this.querySelector<HTMLElement>('.sample')!;
    this.#shown = next;
    if (before && patch(stage, before, next)) return;
    stage.replaceChildren(document.importNode(next, true));
    if (this.example.js) this.#run(stage, dedent(this.example.js));
  }

  /**
   * Run the code that is shown, and not a copy of it, with a `document` that ends at the
   * example. The code is this site's own.
   */
  #run(stage: HTMLElement, code: string): void {
    const scope = {
      querySelector: (s: string) => stage.querySelector(s),
      querySelectorAll: (s: string) => stage.querySelectorAll(s),
      createElement: (name: string) => document.createElement(name),
    };
    // What the examples import is here already.
    new Function('document', 'pageTransition', code.replace(/^import .*;\n+/gm, ''))(scope, pageTransition);
  }

  async #copy(): Promise<void> {
    await navigator.clipboard.writeText(this.#sources[this._language] ?? '');
    this._copied = true;
    setTimeout(() => (this._copied = false), 1500);
  }
}

customElements.define('gallery-example', GalleryExample);
