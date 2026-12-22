import { css, html, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { roundUpHeights, roundUpWidths } from './layout-round.js';
import { LayoutRounding } from './layout-rounding.js';
import { WinElement } from './win-element.js';

/** What an item asks of the row it is in. */
export interface SelectorItemOwner extends HTMLElement {
  /** `selected` or `disabled` has changed. */
  itemChanged(item: SelectorItemBase): void;
}

/** The icon and the label of an item, both with their own line of text. */
export const selectorItemStyles = css`
  .content[hidden],
  .icon[hidden],
  .text[hidden] {
    display: none;
  }
  .icon {
    align-self: center;
    flex: none;
    display: grid;
    place-items: center;
    width: 16px;
    height: 20px;
    font: 400 16px/1 var(--win-font-family-icons);
  }
  .icon ::slotted(*) {
    display: block;
    max-width: 16px;
    max-height: 16px;
  }
  /* The half pixel is DirectWrite's baseline (see info-bar.styles.ts). */
  .text {
    display: block;
    position: relative;
    top: 0.5px;
    flex: none;
    line-height: var(--win-text-block-line-height, 1.330078);
    white-space: nowrap;
  }
`;

/**
 * What an item of SelectorBar and one of the toolkit's Segmented share: an icon, a label or
 * both, and being selected, disabled and the place where Tab stops. See selector-base.ts for
 * the row they are in.
 */
export abstract class SelectorItemBase extends WinElement {
  static override properties: PropertyDeclarations = {
    icon: { type: String, reflect: true },
    selected: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    value: { type: String, reflect: true },
    _rowDisabled: { state: true },
    _tabStop: { state: true },
  };

  /** A glyph of the icon font, for example `\uE823`. For anything else use the `icon` slot. */
  declare icon: string | undefined;
  /** Whether this item is selected. Set it to select the item. */
  declare selected: boolean;
  /** The item takes no input and the keyboard skips it. */
  declare disabled: boolean;
  /** Free for the page to use: the name of the view, for example. */
  declare value: string | undefined;

  declare private _rowDisabled: boolean;
  declare private _tabStop: boolean;

  #rounding = new LayoutRounding(this, this.roundsWith, () => this.round());
  #text: MutationObserver | null = null;

  constructor() {
    super();
    this.icon = undefined;
    this.selected = false;
    this.disabled = false;
    this.value = undefined;
    this._rowDisabled = false;
    this._tabStop = false;
  }

  /** True when the item or all of the row is disabled. */
  get isDisabled(): boolean {
    return this.disabled || this._rowDisabled;
  }

  /** From the row: whether all of it is disabled, and whether Tab stops at this item. @internal */
  place(rowDisabled: boolean, tabStop: boolean): void {
    this._rowDisabled = rowDisabled;
    this._tabStop = tabStop;
  }

  get #owner(): SelectorItemOwner | null {
    const parent = this.parentElement;
    return parent && 'itemChanged' in parent ? (parent as SelectorItemOwner) : null;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // A text edited in place, as frameworks do, changes no slot.
    this.#text ??= new MutationObserver(() => this.requestUpdate());
    this.#text.observe(this, { characterData: true, subtree: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#text?.disconnect();
  }

  #inSlot(slot: string): boolean {
    return [...this.children].some((el) => el.slot === slot);
  }

  protected get hasIcon(): boolean {
    return !!this.icon || this.#inSlot('icon');
  }

  protected get hasText(): boolean {
    return this.#inSlot('') || [...this.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && !!n.textContent?.trim());
  }

  protected renderIcon(): TemplateResult {
    return html`<span part="icon" class="icon" aria-hidden="true" ?hidden=${!this.hasIcon}
      ><slot name="icon" @slotchange=${this.#onSlotChange}>${this.icon ?? ''}</slot></span
    >`;
  }

  protected renderText(): TemplateResult {
    return html`<span part="label" class="text" ?hidden=${!this.hasText}
      ><slot @slotchange=${this.#onSlotChange}></slot></span
    >`;
  }

  #onSlotChange(): void {
    this.requestUpdate();
    this.#rounding.queue();
  }

  /** The shadow elements whose size the rounding depends on. */
  protected get roundsWith(): string {
    return '.text';
  }

  /** Put the text on the device pixel grid, as XAML does. */
  protected round(): void {
    const text = [this.renderRoot.querySelector<HTMLElement>('.text')];
    roundUpWidths(text);
    roundUpHeights(text);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const disabled = this.isDisabled;
    this.internals.ariaSelected = String(this.selected);
    this.internals.ariaDisabled = disabled ? 'true' : null;
    if (!disabled) this.tabIndex = this._tabStop ? 0 : -1;
    else if (this.hasAttribute('tabindex')) {
      this.removeAttribute('tabindex');
      if (this.matches(':focus')) this.blur();
    }
    if (changed.has('selected') || changed.has('disabled')) this.#owner?.itemChanged(this);
  }
}
