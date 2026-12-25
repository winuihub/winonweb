import type { PropertyDeclarations, PropertyValues } from 'lit';
import { WinElement } from '../base/win-element.js';

/** What an item asks of the list it is in. */
export interface ListItemOwner {
  /** `selected` or `disabled` has changed. */
  itemChanged(item: ListItemBase): void;
}

/** What the list tells each of its items. */
export interface ListItemPlace {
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
const ALONE: ListItemPlace = { disabled: false, tabStop: false, interactive: false, mark: 'none', selectable: false };

export const still = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** What the items of ListView and GridView have in common: all but their look. */
export abstract class ListItemBase extends WinElement {
  static override properties: PropertyDeclarations = {
    selected: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    value: { type: String, reflect: true },
    _place: { state: true },
  };

  /** Whether this item is selected. Set it to select the item. */
  declare selected: boolean;
  /** The item takes no input and the keyboard skips it. */
  declare disabled: boolean;
  /** Free for the page to use: an id, for example. */
  declare value: string | undefined;

  /** What the list has said about it. */
  declare protected _place: ListItemPlace;

  #owner: ListItemOwner | null = null;

  constructor() {
    super();
    this.selected = false;
    this.disabled = false;
    this.value = undefined;
    this._place = ALONE;
    this.addEventListener('pointerdown', this.#onPointerDown);
  }

  /** True when the item or all of the list is disabled. */
  get isDisabled(): boolean {
    return this.disabled || this._place.disabled;
  }

  /** From the list, or null when the item is no longer in it. @internal */
  place(owner: ListItemOwner | null, place: ListItemPlace = ALONE): void {
    this.#owner = owner;
    const old = this._place;
    if ((Object.keys(place) as (keyof ListItemPlace)[]).some((key) => place[key] !== old[key])) this._place = place;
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
    const old = (changed as Map<string, unknown>).get('_place') as ListItemPlace | undefined;
    if (old && old !== ALONE && (old.mark === 'check-box') !== (mark === 'check-box')) this.checkBoxChanged(mark === 'check-box');
    if (changed.has('selected') || changed.has('disabled')) this.#owner?.itemChanged(this);
  }

  /** The item has got a check box, or has it no longer. */
  protected checkBoxChanged(_entering: boolean): void {}
}
