import { html, nothing, type PropertyValues } from 'lit';
import { inverted } from '../base/inverted.js';
import { WinElement } from '../base/win-element.js';
import { roundUpWidths } from '../base/layout-round.js';
import { pressUpDownChevron, turnUpDownChevron, upDownChevronPath } from '../base/animated-chevron-up-down.js';
import { flyoutSurfaceStyles } from '../flyout/flyout.styles.js';
import { NavigationPopup } from './navigation-popup.js';
import { animatePaneIcon, settingsIcon, type PaneIcon } from './navigation-view-icons.js';
import { navigationViewItemStyles } from './navigation-view-item.styles.js';
import {
  DEFAULT_LAYOUT,
  entriesIn,
  sameLayout,
  type NavigationEntry,
  type NavigationEntryLayout,
  type NavigationItemOwner,
} from './navigation-view-types.js';

/** Each level below the top moves an entry's content by this much (c_itemIndentation). */
export const INDENT = 31;

/**
 * An item of a `<win-navigation-view>`: a page to go to, a command, or a parent of other
 * items (WinUI NavigationViewItem).
 *
 * @summary A destination in a navigation view's pane, with an icon, a label and, if it has any, child items.
 *
 * Put it in the view's `menu` or `footer-menu` slot, or in another item's `menu` slot to
 * nest it. Children open in place in an open pane, and in a flyout from a closed or a top
 * pane.
 *
 * @slot - The label (WinUI's Content). Plain text also names the item and its tooltip.
 * @slot icon - A 16px icon, when a glyph from the `icon` attribute will not do (WinUI's Icon).
 * @slot info-badge - A badge at the end of the row (WinUI's InfoBadge).
 * @slot menu - Child items, headers and separators (WinUI's MenuItems).
 *
 * @csspart row - The row: the button with the fill and the focus ring.
 * @csspart indicator - The selection indicator.
 * @csspart icon - The icon's box.
 * @csspart label - The label.
 */
export class WinNavigationViewItem extends WinElement implements NavigationEntry {
  static override styles = [WinElement.styles, flyoutSurfaceStyles, navigationViewItemStyles];

  static override properties = {
    icon: { type: String, reflect: true },
    selected: { type: Boolean, reflect: true },
    expanded: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    selectsOnInvoked: { attribute: 'no-select', converter: inverted, reflect: true },
    hasUnrealizedChildren: { type: Boolean, attribute: 'has-unrealized-children', reflect: true },
    value: { type: String, reflect: true },
    _layout: { state: true },
    _hasIcon: { state: true },
    _hasLabel: { state: true },
    _labelIsText: { state: true },
    _hasBadge: { state: true },
    _hasChildren: { state: true },
    _pressed: { state: true },
    _indicator: { state: true },
    _tabStop: { state: true },
  };

  /** A glyph of the icon font, for example `\uE80F`. For anything else use the `icon` slot. */
  declare icon: string | undefined;
  /** Whether this is the view's selected item. Setting it selects it; the view keeps one at a time. */
  declare selected: boolean;
  /** Whether the children show (WinUI's IsExpanded). */
  declare expanded: boolean;
  /** Disables the item: it can be neither invoked nor focused. */
  declare disabled: boolean;
  /** Whether invoking the item selects it. The `no-select` attribute turns it off, for a command. */
  declare selectsOnInvoked: boolean;
  /** Shows the chevron before there are children: fill them in on the view's `expanding` event. */
  declare hasUnrealizedChildren: boolean;
  /** Free for the page to use: a route, for example. */
  declare value: string | undefined;

  declare private _layout: NavigationEntryLayout;
  declare private _hasIcon: boolean;
  declare private _hasLabel: boolean;
  declare private _labelIsText: boolean;
  declare private _hasBadge: boolean;
  declare private _hasChildren: boolean;
  declare private _pressed: boolean;
  declare private _indicator: boolean;
  declare private _tabStop: boolean;

  /** @internal The settings item draws an animated gear, and no label on top. */
  paneIcon: PaneIcon | null = null;

  #owner: NavigationItemOwner | null = null;
  #popup: NavigationPopup;
  #chevronAnimations: Animation[] = [];
  #chevronPressed = false;
  #releaseTimer: ReturnType<typeof setTimeout> | undefined;
  #pointerId: number | null = null;
  #text: MutationObserver | null = null;

  constructor() {
    super();
    this.icon = undefined;
    this.selected = false;
    this.expanded = false;
    this.disabled = false;
    this.selectsOnInvoked = true;
    this.hasUnrealizedChildren = false;
    this.value = undefined;
    this._layout = DEFAULT_LAYOUT;
    this._hasIcon = false;
    this._hasLabel = false;
    this._labelIsText = true;
    this._hasBadge = false;
    this._hasChildren = false;
    this._pressed = false;
    this._indicator = false;
    this._tabStop = false;
    this.#popup = new NavigationPopup({
      popup: () => this.renderRoot.querySelector<HTMLElement>('.popup'),
      anchor: () => this,
      placement: () => (this._layout.position === 'top' ? 'bottom-start' : 'right-start'),
      margin: -4,
      opener: () => this.rowElement,
      dismiss: () => (this.expanded = false),
    });
  }

  // --- For the view --------------------------------------------------------------------

  /** @internal */
  applyLayout(layout: NavigationEntryLayout, owner: NavigationItemOwner | null): void {
    this.#owner = owner;
    if (!sameLayout(layout, this._layout)) this._layout = layout;
    this.#layoutChildren();
  }

  /** @internal */
  get layout(): NavigationEntryLayout {
    return this._layout;
  }

  /** The child entries: items, headers and separators. @internal */
  get entries(): NavigationEntry[] {
    return entriesIn(this, 'menu');
  }

  /** Whether it can expand (WinUI: has children, or HasUnrealizedChildren). @internal */
  get isParent(): boolean {
    return this.hasUnrealizedChildren || this.entries.length > 0;
  }

  /** Whether the children are on screen, in place or in an open flyout. @internal */
  get childrenVisible(): boolean {
    return this.expanded && this.isParent;
  }

  /** @internal */
  get rowElement(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.row') ?? null;
  }

  /** @internal */
  get indicatorElement(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.indicator') ?? null;
  }

  /** @internal */
  set indicator(on: boolean) {
    this._indicator = on;
  }
  get indicator(): boolean {
    return this._indicator;
  }

  /** @internal */
  set tabStop(on: boolean) {
    this._tabStop = on;
  }
  get tabStop(): boolean {
    return this._tabStop;
  }

  /** In the top bar an item is as wide as its label, which WinUI rounds up. @internal */
  roundWidth(): void {
    const label = this.renderRoot?.querySelector<HTMLElement>('.label');
    if (!label) return;
    if (this._layout.position === 'top') roundUpWidths([label]);
    else label.style.minWidth = '';
  }

  /** The label's text, with runs of white space collapsed. */
  get label(): string {
    let text = '';
    for (const node of this.childNodes) {
      if (node instanceof Element ? node.slot === '' : node.nodeType === Node.TEXT_NODE) text += node.textContent ?? '';
    }
    return text.replace(/\s+/g, ' ').trim();
  }

  override focus(options?: FocusOptions): void {
    this.rowElement?.focus(options);
  }

  override blur(): void {
    this.rowElement?.blur();
  }

  /** Invoke the item, as a click on it does. */
  override click(): void {
    this.rowElement?.click();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#readSlots();
    // A label edited in place changes no slot, but it does change the width and the tooltip.
    this.#text ??= new MutationObserver((records) => {
      const own = (node: Node): boolean => node.parentElement?.closest('win-navigation-view-item') === this;
      if (records.some((r) => own(r.target))) this.#onSlotChange();
    });
    this.#text.observe(this, { characterData: true, subtree: true });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#text?.disconnect();
    this.#popup.hide();
    this.#endPointer();
    this.#restChevron();
    this._pressed = false;
    this._indicator = false;
    this.#owner = null;
  }

  // --- Rendering -------------------------------------------------------------------------

  override render() {
    const { position, depth, closedCompact, childrenInFlyout } = this._layout;
    const iconOnly = position === 'top' && (!this._hasLabel || this.paneIcon === 'settings');
    const chevron = this._hasChildren && !closedCompact;
    const open = this.expanded && this._hasChildren;
    const label = this.label;
    const classes = [
      'row',
      position,
      this._hasIcon ? 'has-icon' : 'no-icon',
      iconOnly || !this._hasLabel ? 'no-label' : '',
      closedCompact ? 'compact' : '',
      chevron ? 'has-chevron' : '',
      this._hasBadge ? 'has-badge' : '',
      this.selected ? 'selected' : '',
      open ? 'expanded' : '',
      this._pressed ? 'pressed' : '',
      this.disabled ? 'disabled' : '',
    ];
    // The label is hidden, or cut off, where only the icon column shows.
    const tip = label && (closedCompact || iconOnly) ? label : '';
    return html`<div
        part="row"
        id="row"
        class=${classes.filter(Boolean).join(' ')}
        style=${`--_indent: ${depth * INDENT}px`}
        role="button"
        tabindex=${this.disabled ? nothing : this._tabStop ? 0 : -1}
        aria-current=${this.selected ? 'page' : nothing}
        aria-expanded=${this._hasChildren ? (open ? 'true' : 'false') : nothing}
        aria-disabled=${this.disabled ? 'true' : nothing}
        aria-label=${tip || nothing}
        aria-labelledby=${tip && this._hasBadge ? 'row badge' : nothing}
        @click=${this.#onClick}
        @keydown=${this.#onKeyDown}
        @focus=${this.#onFocus}
        @pointerdown=${this.#onPointerDown}
        @pointerenter=${this.#onPointerEnter}
        @pointerleave=${this.#onPointerLeave}
      >
        <span class="ring"></span>
        <span part="icon" class="icon" aria-hidden="true"
          ><slot name="icon" @slotchange=${this.#onSlotChange}
            >${this.paneIcon === 'settings'
              ? html`<svg viewBox="-8 -8 16 16" focusable="false">${settingsIcon}</svg>`
              : (this.icon ?? '')}</slot
          ></span
        >
        <span part="label" class="label ${this._labelIsText ? 'text' : ''}"
          ><slot @slotchange=${this.#onSlotChange}></slot
        ></span>
        <span class="badge" id="badge"><slot name="info-badge" @slotchange=${this.#onSlotChange}></slot></span>
        <span class="chevron-box" aria-hidden="true"
          ><svg class="chevron" viewBox="-6 -6 12 12" focusable="false">${upDownChevronPath}</svg></span
        >
        <span part="indicator" class="indicator ${this._indicator ? 'on' : ''}"></span>
      </div>
      ${tip ? html`<win-tooltip for="row">${tip}</win-tooltip>` : nothing}
      <div
        class=${childrenInFlyout ? `popup ${open ? 'open' : ''}` : 'group'}
        popover=${childrenInFlyout ? 'manual' : nothing}
        ?hidden=${!childrenInFlyout && !open}
        role="group"
        aria-label=${label || nothing}
      >
        <div class=${childrenInFlyout ? 'surface' : ''}><slot name="menu" @slotchange=${this.#onSlotChange}></slot></div>
      </div>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('hasUnrealizedChildren') || changed.has('paneIcon') || changed.has('icon')) this.#readSlots();
    if (changed.has('_layout')) {
      this.setState('top', this._layout.position === 'top');
      // The children move to or from a popover: what it showed as a flyout is gone.
      const before = changed.get('_layout') as NavigationEntryLayout | undefined;
      if (before?.childrenInFlyout && !this._layout.childrenInFlyout) this.#popup.hide();
    }
    if (changed.has('expanded') && this.hasUpdated) this.#owner?.itemExpanding(this);
    if (changed.has('disabled') && this.disabled) {
      this.#endPointer();
      this.#setPressed(false);
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('expanded') || changed.has('_layout') || changed.has('_hasChildren')) {
      if (this._layout.childrenInFlyout && this.expanded && this._hasChildren) this.#popup.show();
      else this.#popup.hide();
    }
    if (changed.has('expanded') && changed.get('expanded') !== undefined) {
      this.#turnChevron();
      this.#owner?.itemExpanded(this);
    }
    if (changed.has('selected') && changed.get('selected') !== undefined) this.#owner?.itemSelectedChanged(this);
  }

  // --- Slots -----------------------------------------------------------------------------

  #readSlots(): void {
    const has = (slot: string): boolean => [...this.children].some((el) => el.slot === slot);
    this._hasIcon = !!this.icon || this.paneIcon !== null || has('icon');
    this._labelIsText = !has('');
    this._hasLabel = !this._labelIsText || this.label !== '';
    this._hasBadge = has('info-badge');
    this._hasChildren = this.isParent;
  }

  #onSlotChange(): void {
    this.#readSlots();
    this.#layoutChildren();
    this.requestUpdate();
    this.#owner?.itemContentChanged(this);
  }

  #layoutChildren(): void {
    const { position, depth, childrenInFlyout } = this._layout;
    const layout: NavigationEntryLayout = childrenInFlyout
      ? { position: position === 'top' ? 'overflow' : 'left', depth: 0, closedCompact: false, childrenInFlyout: false }
      : { position, depth: depth + 1, closedCompact: false, childrenInFlyout: false };
    for (const entry of this.entries) entry.applyLayout(layout, this.#owner);
  }

  // --- Chevron ---------------------------------------------------------------------------

  get #chevron(): Element | null {
    return this.renderRoot?.querySelector('.chevron') ?? null;
  }

  #restChevron(): void {
    clearTimeout(this.#releaseTimer);
    this.#chevronPressed = false;
    for (const a of this.#chevronAnimations) a.cancel();
    this.#chevronAnimations = [];
  }

  #turnChevron(): void {
    const pressed = this.#chevronPressed;
    this.#restChevron();
    this.#chevronAnimations = turnUpDownChevron(this.#chevron, this.expanded, pressed);
  }

  #setPressed(on: boolean): void {
    if (on === this._pressed) return;
    this._pressed = on;
    if (this.paneIcon) animatePaneIcon(this.renderRoot, this.paneIcon, on);
    clearTimeout(this.#releaseTimer);
    if (on) {
      if (this.#chevronPressed) return;
      this.#restChevron();
      this.#chevronPressed = true;
      this.#chevronAnimations = pressUpDownChevron(this.#chevron, this.expanded);
    } else {
      // The click that follows turns the chevron from its pressed place (see Expander).
      this.#releaseTimer = setTimeout(() => this.#chevronPressed && this.#restChevron(), 50);
    }
  }

  // --- Input -----------------------------------------------------------------------------

  #onChevron(e: Event): boolean {
    const box = this.renderRoot.querySelector('.chevron-box');
    return !!box && e.composedPath().includes(box);
  }

  #onClick(e: MouseEvent): void {
    if (this.disabled || e.defaultPrevented) return;
    // The chevron only opens and closes the children; so does a second press on an item
    // whose children show in a flyout, where WinUI's light dismiss takes the press.
    if (this.#onChevron(e) || (this.#popup.shown && this.expanded)) this.expanded = !this.expanded;
    else this.#owner?.invokeItem(this);
  }

  #onKeyDown(e: KeyboardEvent): void {
    if (this.disabled || e.defaultPrevented) return;
    if ((e.key === 'Enter' || e.key === ' ') && !e.altKey && !e.ctrlKey && !e.metaKey) {
      // NavigationView invokes on the key's way down, and ignores its repeats.
      e.preventDefault();
      if (!e.repeat) this.click();
      return;
    }
    this.#owner?.itemKeyDown(this, e);
  }

  #onFocus(): void {
    this.#owner?.itemFocused(this);
  }

  #onPointerDown(e: PointerEvent): void {
    if (e.button !== 0 || this.disabled || this.#onChevron(e)) return;
    this.#pointerId = e.pointerId;
    window.addEventListener('pointerup', this.#onPointerEnd, true);
    window.addEventListener('pointercancel', this.#onPointerEnd, true);
    this.#setPressed(true);
  }

  #onPointerEnter(e: PointerEvent): void {
    if (e.pointerId === this.#pointerId) this.#setPressed(true);
  }

  #onPointerLeave(e: PointerEvent): void {
    if (e.pointerId === this.#pointerId) this.#setPressed(false);
  }

  #onPointerEnd = (e: PointerEvent): void => {
    if (e.pointerId !== this.#pointerId) return;
    this.#endPointer();
    this.#setPressed(false);
  };

  #endPointer(): void {
    this.#pointerId = null;
    window.removeEventListener('pointerup', this.#onPointerEnd, true);
    window.removeEventListener('pointercancel', this.#onPointerEnd, true);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-navigation-view-item': WinNavigationViewItem;
  }
}
