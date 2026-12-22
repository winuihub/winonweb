import { html, type PropertyValues } from 'lit';
import { roundUpHeights } from '../base/layout-round.js';
import { LayoutRounding } from '../base/layout-rounding.js';
import { WinElement } from '../base/win-element.js';
import { listViewItemStyles } from './list-view-item.styles.js';

/** What an item asks of the list it is in. */
export interface ListViewItemOwner {
  /** `selected` or `disabled` has changed. */
  itemChanged(item: WinListViewItem): void;
}

/** What the list tells each of its items. */
export interface ListViewItemPlace {
  /** All of the list is disabled. */
  disabled: boolean;
  /** Tab stops at this item. */
  tabStop: boolean;
  /** It can be selected or clicked, and so shows hover and press. */
  interactive: boolean;
  /** How it shows that it is selected, besides its fill. */
  mark: 'indicator' | 'check-box' | 'none';
  /** It can be selected: otherwise it is not called "not selected" either. */
  selectable: boolean;
}

/** Outside a list. */
const ALONE: ListViewItemPlace = { disabled: false, tabStop: false, interactive: false, mark: 'none', selectable: false };

const still = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * An item of a `win-list-view`.
 *
 * @summary One of the items of a list view. Exposed as an option.
 *
 * ```html
 * <win-list-view-item value="42">Kendall Collins</win-list-view-item>
 * ```
 *
 * The item is at least 40 high and adds no space above or below its content: give content of more
 * than one line some padding. Text is cut off where it does not fit. Set `white-space: normal` on
 * the item to wrap it.
 *
 * `padding`, `min-height` and `min-width` on the item are WinUI's Padding, MinHeight and MinWidth.
 *
 * @slot - The item's content: text, or any elements. A click on a button or a link inside it
 *   does not select the item.
 *
 * @csspart fill - The background, 4 from the sides and 2 from the items above and below.
 * @csspart content - The room for the content.
 * @csspart indicator - The bar at the start of a selected item.
 * @csspart check-box - The check box of `selection-mode="multiple"`.
 *
 * @cssstate disabled - The item or all of the list is disabled.
 * @cssstate interactive - It can be selected or clicked.
 * @cssstate indicator - Selected items have the indicator.
 * @cssstate check-box - The item has a check box.
 * @cssstate control-pressed - A control inside the item is pressed, and not the item.
 */
export class WinListViewItem extends WinElement {
  static override styles = [WinElement.styles, listViewItemStyles];

  static override properties = {
    selected: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    value: { type: String, reflect: true },
    _place: { state: true },
    _text: { state: true },
  };

  /** Whether this item is selected. Set it to select the item. */
  declare selected: boolean;
  /** The item takes no input and the keyboard skips it. */
  declare disabled: boolean;
  /** Free for the page to use: an id, for example. */
  declare value: string | undefined;

  declare private _place: ListViewItemPlace;
  /** Nothing but text in it. */
  declare private _text: boolean;

  #owner: ListViewItemOwner | null = null;

  constructor() {
    super();
    this.selected = false;
    this.disabled = false;
    this.value = undefined;
    this._place = ALONE;
    this._text = false;
    this.addEventListener('pointerdown', this.#onPointerDown);
    new LayoutRounding(this, '.content', () => roundUpHeights([this.renderRoot.querySelector<HTMLElement>('.content')]));
  }

  /** True when the item or all of the list is disabled. */
  get isDisabled(): boolean {
    return this.disabled || this._place.disabled;
  }

  /** From the list, or null when the item is no longer in it. @internal */
  place(owner: ListViewItemOwner | null, place: ListViewItemPlace = ALONE): void {
    this.#owner = owner;
    const old = this._place;
    if ((Object.keys(place) as (keyof ListViewItemPlace)[]).some((key) => place[key] !== old[key])) this._place = place;
  }

  /** Whether the event comes from a control inside the item, which keeps it for itself. @internal */
  holdsControl(e: Event): boolean {
    for (const node of e.composedPath()) {
      if (node === this) return false;
      if (!(node instanceof HTMLElement)) continue;
      if (node.tabIndex >= 0 || node.isContentEditable || node.matches('label, :disabled')) return true;
    }
    return false;
  }

  #onPointerDown(e: PointerEvent): void {
    if (!this.holdsControl(e)) return;
    this.setState('control-pressed', true);
    const end = (): void => {
      this.setState('control-pressed', false);
      for (const type of ['pointerup', 'pointercancel']) window.removeEventListener(type, end, true);
    };
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, end, true);
  }

  #onSlotChange(): void {
    this._text = this.childElementCount === 0;
  }

  override render() {
    return html`<span part="fill" class="fill"></span>
      <div part="content" class="content ${this._text ? 'text' : ''}"><slot @slotchange=${this.#onSlotChange}></slot></div>
      <span part="indicator" class="indicator"></span>
      <span class="box-clip" aria-hidden="true"
        ><span part="check-box" class="box"><span class="glyph">&#xE73E;</span></span></span
      >
      <span class="focus-ring"></span>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!this.hasUpdated) this._text = this.childElementCount === 0;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const { tabStop, interactive, mark, selectable } = this._place;
    const disabled = this.isDisabled;
    this.internals.role = interactive ? 'option' : 'listitem';
    this.internals.ariaSelected = selectable ? String(this.selected) : null;
    this.internals.ariaDisabled = disabled ? 'true' : null;
    this.setState('disabled', disabled);
    this.setState('interactive', interactive && !disabled);
    this.setState('indicator', mark === 'indicator');
    this.setState('check-box', mark === 'check-box');
    if (!disabled && this.#owner) this.tabIndex = tabStop ? 0 : -1;
    else if (this.hasAttribute('tabindex')) {
      this.removeAttribute('tabindex');
      if (this.matches(':focus')) this.blur();
    }
    const old = (changed as Map<string, unknown>).get('_place') as ListViewItemPlace | undefined;
    if (old && old !== ALONE && (old.mark === 'check-box') !== (mark === 'check-box')) this.#slide(mark === 'check-box');
    if (changed.has('selected') || changed.has('disabled')) this.#owner?.itemChanged(this);
  }

  /** The check box slides in from its own edge, or out, and the content makes room for it. */
  #slide(entering: boolean): void {
    const box = this.renderRoot.querySelector<HTMLElement>('.box')!;
    const content = this.renderRoot.querySelector<HTMLElement>('.content')!;
    for (const el of [box, content]) for (const running of el.getAnimations?.() ?? []) running.cancel();
    if (still() || typeof box.animate !== 'function') return;
    const side = getComputedStyle(this).direction === 'rtl' ? -1 : 1;
    const shifted = (px: number) => ({ transform: `translateX(${px * side}px)`, visibility: 'visible' });
    const timing = entering
      ? { duration: 250, easing: 'cubic-bezier(0, 0, 0, 1)' }
      : { duration: 167, easing: 'cubic-bezier(1, 0, 1, 1)' };
    box.animate(entering ? [shifted(-20), shifted(0)] : [shifted(0), shifted(-20)], timing);
    content.animate([shifted(entering ? -28 : 28), shifted(0)], timing);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-list-view-item': WinListViewItem;
  }
}
