import { html, nothing, type LitElement, type ReactiveController, type TemplateResult } from 'lit';
import { LayoutRounding } from '../base/layout-rounding.js';
import { roundUpHeights, roundUpWidths } from '../base/layout-round.js';

/** The content's place: at the end of the row, alone at its start, or under the header. */
export type SettingsContentAlignment = 'right' | 'left' | 'vertical';
export type SettingsHorizontalContentAlignment = 'left' | 'center' | 'right' | 'stretch';

export interface SettingsRowHost extends LitElement {
  header: string | undefined;
  description: string | undefined;
  icon: string | undefined;
}

/** Controls that have no text of their own, and so need the card's header for a name. */
const UNNAMED =
  'input, select, textarea, win-combo-box, win-number-box, win-password-box, win-progress-bar, win-progress-ring, ' +
  'win-radio-group, win-slider, win-text-box, win-toggle-switch';

const hasContent = (slot: HTMLSlotElement): boolean =>
  slot.assignedNodes({ flatten: true }).some((n) => n.nodeType === Node.ELEMENT_NODE || !!n.textContent?.trim());

const hasElements = (slot: HTMLSlotElement): boolean => slot.assignedElements({ flatten: true }).length > 0;

/**
 * The inside of a SettingsCard: icon, header, description and content. SettingsExpander has
 * one in its header too, as the toolkit's template has a SettingsCard there.
 *
 * It keeps track of what the slots hold, rounds the text's sizes up to device pixels, and
 * names the content's control after the header when it has no name.
 */
export class SettingsRow implements ReactiveController {
  readonly #host: SettingsRowHost;
  readonly #rounding: LayoutRounding;
  /** The controls named here, and the name each got. */
  readonly #named = new Map<Element, string>();
  #icon = false;
  #header = false;
  #headerElements = false;
  #description = false;
  #descriptionElements = false;
  #content = false;
  #contentElements = false;

  /** `afterRound` runs with each layout rounding, after the row's own. */
  constructor(host: SettingsRowHost, observe = '', afterRound?: () => void) {
    this.#host = host;
    host.addController(this);
    this.#rounding = new LayoutRounding(host, `.row, .header-text, .description, .content-box${observe}`, () => {
      this.#round();
      afterRound?.();
    });
  }

  get hasHeader(): boolean {
    return this.#header || !!this.#host.header;
  }

  get hasDescription(): boolean {
    return this.#description || !!this.#host.description;
  }

  /** Round again after a change in layout that the row cannot see. */
  queueRound(): void {
    this.#rounding.queue();
  }

  hostUpdated(): void {
    this.#nameContent();
  }

  /** The id of the header for `aria-labelledby`, if there is one. */
  get labelledBy(): string | typeof nothing {
    return this.hasHeader ? 'header' : nothing;
  }

  get describedBy(): string | typeof nothing {
    return this.hasDescription ? 'description' : nothing;
  }

  /** Classes for the `.row` grid. */
  classes(alignment: SettingsContentAlignment, horizontal: SettingsHorizontalContentAlignment): string {
    const place = alignment === 'left' || alignment === 'vertical' ? alignment : 'end';
    const spaced = this.#content && (this.hasHeader || this.hasDescription);
    return `row ${place} align-${horizontal} ${spaced ? 'spaced' : ''}`;
  }

  render(disabled: boolean): TemplateResult {
    const { icon, header, description } = this.#host;
    const changed = this.#onSlotChange;
    return html`<span part="header-icon" class="icon" aria-hidden="true" ?hidden=${!this.#icon && !icon}
        ><slot name="icon" @slotchange=${changed}>${icon ?? ''}</slot></span
      >
      <div class="header-panel">
        <div part="header" class="header-text ${this.#headerElements ? '' : 'text'}" id="header" ?hidden=${!this.hasHeader}
          ><slot name="header" @slotchange=${changed}>${header ?? ''}</slot></div
        >
        <div
          part="description"
          class="description ${this.#descriptionElements ? '' : 'text'}"
          id="description"
          ?hidden=${!this.hasDescription}
          ><slot name="description" @slotchange=${changed}>${description ?? ''}</slot></div
        >
      </div>
      <div part="content" class="row-content" ?hidden=${!this.#content} ?inert=${disabled}
        ><div class="content-box ${this.#contentElements ? '' : 'text'}"
          ><slot @slotchange=${changed}></slot></div
      ></div>`;
  }

  #onSlotChange = (e: Event): void => {
    const slot = e.target as HTMLSlotElement;
    const filled = hasContent(slot);
    const elements = hasElements(slot);
    switch (slot.name) {
      case 'icon':
        this.#icon = filled;
        break;
      case 'header':
        this.#header = filled;
        this.#headerElements = elements;
        break;
      case 'description':
        this.#description = filled;
        this.#descriptionElements = elements;
        break;
      default:
        this.#content = filled;
        this.#contentElements = elements;
    }
    this.#host.requestUpdate();
    this.#rounding.queue();
  };

  /** As SettingsCard.SetAccessibleContentName: a control without a name gets the header's. */
  #nameContent(): void {
    const root = this.#host.renderRoot as ShadowRoot;
    const slot = root.querySelector<HTMLSlotElement>('.content-box slot');
    const controls = new Set(slot?.assignedElements({ flatten: true }).filter((el) => el.matches(UNNAMED)));
    const header = root.querySelector<HTMLSlotElement>('slot[name="header"]');
    const nodes = this.#header ? (header?.assignedNodes({ flatten: true }) ?? []) : [];
    const name = this.#header ? nodes.map((n) => n.textContent ?? '').join('').trim() : (this.#host.header ?? '');
    for (const [el, given] of this.#named) {
      if (controls.has(el) && name && el.getAttribute('aria-label') === given) continue;
      this.#named.delete(el);
      if (el.getAttribute('aria-label') === given) this.#setName(el, null);
    }
    if (!name) return;
    for (const el of controls) {
      if (this.#named.get(el) === name) continue;
      if (!this.#named.has(el) && this.#isNamed(el)) continue;
      this.#named.set(el, name);
      this.#setName(el, name);
    }
  }

  #setName(el: Element, name: string | null): void {
    if (name === null) el.removeAttribute('aria-label');
    else el.setAttribute('aria-label', name);
    // The controls read it as they render.
    (el as Partial<LitElement>).requestUpdate?.();
  }

  #isNamed(el: Element): boolean {
    if (['aria-label', 'aria-labelledby', 'header', 'label', 'title'].some((a) => el.hasAttribute(a))) return true;
    const own = el as { header?: unknown; label?: unknown; labels?: NodeList | null };
    if ((typeof own.header === 'string' && own.header) || (typeof own.label === 'string' && own.label)) return true;
    return !!own.labels?.length || !!el.querySelector(':scope > [slot="header"]');
  }

  /** TextBlocks take whole device pixels: their height, and at the end of a row their width. */
  #round(): void {
    const root = this.#host.renderRoot;
    roundUpHeights(root.querySelectorAll<HTMLElement>('.header-text, .description, .content-box'));
    roundUpWidths(root.querySelectorAll<HTMLElement>('.content-box.text'));
  }
}
