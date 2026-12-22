import { css, html, type PropertyDeclarations, type PropertyValues } from 'lit';
import type { SelectorItemBase, SelectorItemOwner } from './selector-item-base.js';
import { wheelSideways } from './wheel-sideways.js';
import { WinElement } from './win-element.js';

const scrollBehavior = (): ScrollBehavior =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

/** The row, which scrolls sideways where it has no room. */
export const selectorStyles = css`
  .scroller {
    overflow: auto hidden;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }
  .scroller::-webkit-scrollbar {
    display: none;
  }
`;

/**
 * What SelectorBar and the toolkit's Segmented share: a row of items, the selection, one tab
 * stop with the arrow keys inside, and scrolling where the items do not fit.
 */
export abstract class SelectorBase<T extends SelectorItemBase> extends WinElement implements SelectorItemOwner {
  static override properties: PropertyDeclarations = {
    selectedIndex: { type: Number, attribute: 'selected-index', reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  /** Index of the selected item; -1 (default) for none. */
  declare selectedIndex: number;
  /** Disables all items. */
  declare disabled: boolean;

  #items: T[] = [];
  /** The selected items, in order. More than one only if `selectsMany`. */
  #selection: T[] = [];
  /** An index set before there was an item for it. */
  #wanted: number | null = null;
  /** The selection as it was before a change that is still to be reported. */
  #before: T[] | null = null;
  /** Until the user does something, the selected item stays in view when sizes change. */
  #untouched = true;
  #sizes: ResizeObserver | null = null;

  constructor() {
    super();
    this.selectedIndex = -1;
    this.disabled = false;
    this.internals.ariaOrientation = 'horizontal';
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', () => this.requestUpdate());
    for (const type of ['pointerdown', 'wheel', 'keydown'])
      this.addEventListener(type, () => (this.#untouched = false), { passive: true });
  }

  // --- What the two do differently -----------------------------------------------------------

  protected abstract isItem(el: Element): el is T;

  /** Focus selects: the arrow keys do, and so does the first focus when nothing is selected. */
  protected abstract readonly focusSelects: boolean;

  /** Several items can be selected, and selecting one again takes it out. */
  protected get selectsMany(): boolean {
    return false;
  }

  /** Room beside an item that is scrolled into view, for its focus ring. */
  protected abstract readonly ringRoom: number;

  /** The `detail` of `selectionchanged`. */
  protected changeDetail(now: readonly T[], before: readonly T[]): object {
    return { item: now[0] ?? null, previous: before[0] ?? null };
  }

  /** The row or the room for it has another size. */
  protected sizesChanged(_scroller: HTMLElement, _items: HTMLElement): void {}

  // --- Selection -------------------------------------------------------------------------------

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) this.#watchSizes();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#sizes?.disconnect();
  }

  /** The items, in order. */
  get items(): T[] {
    return [...this.children].filter((el): el is T => this.isItem(el));
  }

  /** The selected item. */
  get selectedItem(): T | null {
    return this.#selection[0] ?? null;
  }
  set selectedItem(item: T | null) {
    this.selectedIndex = item ? this.items.indexOf(item) : -1;
  }

  protected get selection(): readonly T[] {
    return this.#selection;
  }

  /** Focus the selected item, or the first one that takes focus. */
  override focus(options?: FocusOptions): void {
    this.#tabStop?.focus(options);
  }

  /** @internal */
  itemChanged(_item: SelectorItemBase): void {
    this.requestUpdate();
  }

  protected override willUpdate(changed: PropertyValues): void {
    const items = (this.#items = this.items);
    const before = this.#selection;
    const now = (this.#selection = this.#resolveSelection(changed));
    this.selectedIndex = this.#wanted ?? (now.length ? items.indexOf(now[0]) : -1);
    for (const item of items) item.selected = now.includes(item);
    for (const item of before)
      if (!items.includes(item)) {
        item.selected = false;
        item.place(false, false);
      }
    const same = now.length === before.length && now.every((item, i) => item === before[i]);
    if (!same && this.hasUpdated) this.#before = before;

    const stop = this.#tabStop;
    for (const item of items) item.place(this.disabled, item === stop);
  }

  #resolveSelection(changed: PropertyValues): T[] {
    const items = this.#items;
    const set = changed.has('selectedIndex');
    if (set) this.#wanted = this.selectedIndex;
    const marked = items.filter((item) => item.selected);
    const added = marked.filter((item) => !this.#selection.includes(item));
    // An item's `selected` in the first markup counts for more than an index.
    if (added.length && !(set && this.hasUpdated)) {
      this.#wanted = null;
      return this.selectsMany ? marked : added.slice(0, 1);
    }
    if (this.#wanted !== null) {
      // An index past the end waits for its item.
      const item = items[this.#wanted];
      if (item || this.#wanted < 0) this.#wanted = null;
      return item ? [item] : [];
    }
    return this.selectsMany ? marked : marked.slice(0, 1);
  }

  /** Where Tab stops: the item that has focus, else the selected one, else the first. */
  get #tabStop(): T | null {
    const items = this.#items.filter((item) => !item.disabled && !item.hidden);
    return (
      items.find((item) => item.matches(':focus')) ??
      this.#selection.find((item) => items.includes(item)) ??
      items[0] ??
      null
    );
  }

  override render() {
    return html`<div class="scroller" @wheel=${this.#onWheel}>
      <div part="items" class="items"><slot @slotchange=${() => this.requestUpdate()}></slot></div>
    </div>`;
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.#watchSizes();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const before = this.#before;
    if (!before) return;
    this.#before = null;
    const now = this.#selection;
    const added = now.find((item) => !before.includes(item));
    if (added) this.#reveal(added, scrollBehavior());
    this.dispatchEvent(new CustomEvent('selectionchanged', { detail: this.changeDetail(now, before) }));
  }

  // --- Scrolling ---------------------------------------------------------------------------

  get #scroller(): HTMLElement {
    return this.renderRoot.querySelector<HTMLElement>('.scroller')!;
  }

  /** The items get their final size after the first layout, or later in a hidden row. */
  #watchSizes(): void {
    const scroller = this.#scroller;
    const row = scroller.querySelector<HTMLElement>('.items')!;
    this.#sizes ??= new ResizeObserver(() => {
      this.sizesChanged(scroller, row);
      const selected = this.#selection[0];
      if (this.#untouched && selected) this.#reveal(selected, 'instant');
    });
    this.#sizes.observe(scroller);
    this.#sizes.observe(row);
  }

  /** Bring an item into view inside the row, without scrolling the page. */
  #reveal(item: T, behavior: ScrollBehavior): void {
    const scroller = this.#scroller;
    const room = scroller.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    const before = box.left - this.ringRoom - room.left;
    const after = box.right + this.ringRoom - room.right;
    const left = before < 0 ? before : after > 0 ? Math.min(before, after) : 0;
    if (left) scroller.scrollBy({ left, behavior });
  }

  #onWheel(e: WheelEvent): void {
    wheelSideways(e.currentTarget as HTMLElement, e);
  }

  // --- Input -------------------------------------------------------------------------------

  #itemOf(e: Event): T | null {
    const item = this.items.find((i) => e.composedPath().includes(i));
    return item && !item.isDisabled ? item : null;
  }

  /** The user picks an item, as opposed to one that focus brings along. */
  #pick(item: T): void {
    this.#select(item, !(this.selectsMany && item.selected));
  }

  #select(item: T, selected = true): void {
    item.selected = selected;
    this.requestUpdate();
  }

  #onClick(e: MouseEvent): void {
    const item = e.defaultPrevented ? null : this.#itemOf(e);
    if (item) this.#pick(item);
  }

  #onFocusIn(e: FocusEvent): void {
    this.requestUpdate();
    if (!this.focusSelects) return;
    const item = this.#itemOf(e);
    const selected = this.#selection[0];
    if (item && (!selected || selected.disabled) && !this.contains(e.relatedTarget as Node | null)) this.#select(item);
  }

  #onKeyDown(e: KeyboardEvent): void {
    const item = this.#itemOf(e);
    if (!item || e.target !== item || e.defaultPrevented || e.altKey || e.metaKey) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) this.#pick(item);
      return;
    }
    const items = this.items.filter((i) => !i.isDisabled && !i.hidden);
    const rtl = getComputedStyle(this).direction === 'rtl';
    const step = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[e.key];
    let next: T | undefined;
    if (step) next = items[items.indexOf(item) + step];
    // In a single row WinUI's Page Up and Page Down go all the way too.
    else if (e.key === 'Home' || e.key === 'PageUp') next = items[0];
    else if (e.key === 'End' || e.key === 'PageDown') next = items[items.length - 1];
    else return;
    e.preventDefault();
    if (!next || next === item) return;
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: scrollBehavior() });
    if (this.focusSelects && !e.ctrlKey) this.#select(next);
  }
}
