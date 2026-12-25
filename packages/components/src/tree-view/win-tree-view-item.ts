import { html, nothing, type PropertyValues } from 'lit';
import { accessibleText } from '../base/accessible-text.js';
import { LayoutRounding } from '../base/layout-rounding.js';
import { WinElement } from '../base/win-element.js';
import type { WinCheckbox } from '../checkbox/win-checkbox.js';
import { treeViewItemStyles } from './tree-view-item.styles.js';

/** What an item asks of the tree it is in. */
export interface TreeItemOwner {
  /** `selected`, `disabled` or `hidden` has changed. */
  itemChanged(): void;
  /** Its children are others. */
  itemsChanged(): void;
  /** Its check box was clicked. */
  itemChecked(item: WinTreeViewItem, on: boolean): void;
  /** It is about to show its children. */
  itemExpanding(item: WinTreeViewItem): void;
  /** It has rendered with its children, or without them. */
  itemExpanded(item: WinTreeViewItem): void;
}

/** What the tree tells each of its items. */
export interface TreeItemPlace {
  /** All of the tree is disabled. */
  disabled: boolean;
  /** Tab stops at this item. */
  tabStop: boolean;
  mode: 'none' | 'single' | 'multiple';
  /** Some of its descendants are selected, and not all. */
  partial: boolean;
  /** From 1, as ARIA counts. */
  level: number;
  position: number;
  size: number;
}

/** Outside a tree. */
const ALONE: TreeItemPlace = { disabled: false, tabStop: false, mode: 'none', partial: false, level: 1, position: 0, size: 0 };

/**
 * An item of a `win-tree-view`, with its children in it.
 *
 * @summary One of the items of a tree view, which can have items of its own.
 *
 * ```html
 * <win-tree-view-item expanded>
 *   Work
 *   <win-tree-view-item>Budget</win-tree-view-item>
 *   <win-tree-view-item>Plan</win-tree-view-item>
 * </win-tree-view-item>
 * ```
 *
 * Nothing says which part is the label: all that is not a `win-tree-view-item` is.
 *
 * @slot - The label, text or any elements, and the item's children: `win-tree-view-item` elements. A
 *   click on a button or a link in the label does not select the item.
 *
 * @csspart row - The row with the fill, without the children.
 * @csspart indicator - The bar at the start of the selected item.
 * @csspart check-box - The `win-checkbox` of `selection-mode="multiple"`.
 * @csspart chevron - The chevron, with the room around it that also takes clicks.
 * @csspart content - The label.
 * @csspart children - The children.
 *
 * @cssstate disabled - The item or all of the tree is disabled.
 * @cssstate interactive - It takes input.
 * @cssstate indicator - A selected item has the indicator.
 * @cssstate check-box - The item has a check box.
 * @cssstate parent - It has children, or says so.
 * @cssstate partial - Some of its descendants are selected, and not all.
 * @cssstate control-pressed - Its chevron, its check box or a control in it is pressed, and not the item.
 */
export class WinTreeViewItem extends WinElement {
  static override styles = [WinElement.styles, treeViewItemStyles];

  /** By hand, so that children need no `slot`. */
  static override shadowRootOptions: ShadowRootInit = { ...WinElement.shadowRootOptions, slotAssignment: 'manual' };

  static override properties = {
    expanded: { type: Boolean, reflect: true },
    selected: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    hidden: { type: Boolean, reflect: true },
    hasUnrealizedChildren: { type: Boolean, attribute: 'has-unrealized-children', reflect: true },
    value: { type: String, reflect: true },
    _place: { state: true },
    _parent: { state: true },
    _text: { state: true },
  };

  /** Whether the children show (WinUI's IsExpanded). */
  declare expanded: boolean;
  /** Whether this item is selected. In the multiple mode its descendants follow, and its ancestors when all of their children are. */
  declare selected: boolean;
  /** The item takes no input and the keyboard skips it. Its children are not disabled with it. */
  declare disabled: boolean;
  /** Shows the chevron before there are children: fill them in on the tree's `expanding` event, and then remove this. */
  declare hasUnrealizedChildren: boolean;
  /** Free for the page to use: an id or a path, for example. */
  declare value: string | undefined;

  declare private _place: TreeItemPlace;
  declare private _parent: boolean;
  /** Nothing but text in the label. */
  declare private _text: boolean;

  #owner: TreeItemOwner | null = null;
  #content: MutationObserver | null = null;

  constructor() {
    super();
    this.expanded = false;
    this.selected = false;
    this.disabled = false;
    this.hasUnrealizedChildren = false;
    this.value = undefined;
    this._place = ALONE;
    this._parent = false;
    this._text = true;
    this.internals.role = 'treeitem';
    new LayoutRounding(this, '.content', { heights: '.content' });
  }

  /** Its children, in order. */
  get items(): WinTreeViewItem[] {
    return [...this.children].filter((el): el is WinTreeViewItem => el instanceof WinTreeViewItem);
  }

  /** The item it is in, or null at the top of the tree. */
  get parentItem(): WinTreeViewItem | null {
    return this.parentElement instanceof WinTreeViewItem ? this.parentElement : null;
  }

  /** True when the item or all of the tree is disabled. */
  get isDisabled(): boolean {
    return this.disabled || this._place.disabled;
  }

  /** Whether some of its descendants are selected and not all, in the multiple mode. */
  get isPartlySelected(): boolean {
    return this._place.partial;
  }

  /** Whether there is something to expand. @internal */
  get canExpand(): boolean {
    return this._parent || this.hasUnrealizedChildren;
  }

  /** The row, without the children. @internal */
  get row(): HTMLElement {
    return this.renderRoot.querySelector<HTMLElement>('.row')!;
  }

  /** From the tree, or null when the item is no longer in it. @internal */
  place(owner: TreeItemOwner | null, place: TreeItemPlace = ALONE): void {
    this.#owner = owner;
    const old = this._place;
    if ((Object.keys(place) as (keyof TreeItemPlace)[]).some((key) => place[key] !== old[key])) this._place = place;
  }

  /** What of the item an event is on: null for none of it, or for a control in the label. @internal */
  hit(e: Event): 'chevron' | 'row' | null {
    const path = e.composedPath();
    const inside = path.slice(0, path.indexOf(this));
    if (!inside.includes(this.row)) return null;
    for (const node of inside) {
      if (!(node instanceof HTMLElement)) continue;
      if (node.tabIndex >= 0 || node.isContentEditable || node.matches('label, :disabled, .check-box')) return null;
      if (this.canExpand && node.classList.contains('chevron') && node.getRootNode() === this.renderRoot) return 'chevron';
    }
    return 'row';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#content ??= new MutationObserver((records) => {
      // The label of an item in it is not its own.
      const own = (node: Node | null) => (node instanceof Element ? node : node?.parentElement)?.closest('win-tree-view-item') === this;
      if (records.some((r) => r.target === this)) this.#assign();
      if (records.some((r) => own(r.target))) this.#name();
    });
    this.#content.observe(this, { childList: true, subtree: true, characterData: true });
    if (this.hasUpdated) this.#assign();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#content?.disconnect();
  }

  /** The label into its slot, and the children into theirs. */
  #assign(): void {
    const items = this.items;
    const label = [...this.childNodes].filter((node): node is Element | Text => (node instanceof Element || node instanceof Text) && !items.includes(node as WinTreeViewItem));
    const slot = (name: string) => this.renderRoot.querySelector<HTMLSlotElement>(`.${name} slot`)!;
    if (typeof slot('content').assign === 'function') {
      slot('content').assign(...label);
      slot('children').assign(...items);
    }
    this._text = !label.some((node) => node instanceof Element);
    this._parent = items.length > 0;
    this.#name();
    this.#owner?.itemsChanged();
  }

  /** Its name is its label, and not that of its children too. */
  #name(): void {
    const label = [...this.childNodes].filter((node) => !(node instanceof WinTreeViewItem));
    this.internals.ariaLabel = accessibleText({ childNodes: label, getAttribute: () => null } as unknown as Element) || null;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has('expanded') && this.hasUpdated && this.expanded) this.#owner?.itemExpanding(this);
  }

  override render() {
    const { mode, level, partial } = this._place;
    return html`<div part="row" class="row" @pointerdown=${this.#onPointerDown} @mousedown=${this.#onMouseDown}>
        <span part="indicator" class="indicator"></span>
        <div class="line" style="padding-inline-start: ${(level - 1) * 16}px">
          ${mode === 'multiple'
            ? html`<win-checkbox
                part="check-box"
                class="check-box"
                tabindex="-1"
                aria-hidden="true"
                .checked=${this.selected}
                .indeterminate=${partial}
                ?disabled=${this.isDisabled}
                @change=${this.#onChange}
              ></win-checkbox>`
            : nothing}
          <span part="chevron" class="chevron" aria-hidden="true">${this.expanded ? '\uE70D' : '\uE76C'}</span>
          <div class="presenter"><div part="content" class="content ${this._text ? 'text' : ''}"><slot></slot></div></div>
        </div>
        <span class="focus-ring"></span>
      </div>
      <div part="children" class="children" role="group" ?hidden=${!this.expanded || !this._parent}><slot name="children"></slot></div>`;
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.#assign();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const { mode, partial, tabStop, level, position, size } = this._place;
    const disabled = this.isDisabled;
    const { internals } = this;
    internals.ariaExpanded = this.canExpand ? String(this.expanded) : null;
    internals.ariaSelected = mode === 'single' ? String(this.selected) : null;
    internals.ariaChecked = mode === 'multiple' ? (partial ? 'mixed' : String(this.selected)) : null;
    internals.ariaDisabled = disabled ? 'true' : null;
    internals.ariaLevel = String(level);
    internals.ariaPosInSet = position ? String(position) : null;
    internals.ariaSetSize = size ? String(size) : null;
    this.setState('disabled', disabled);
    this.setState('interactive', !disabled && !!this.#owner);
    this.setState('indicator', mode === 'single');
    this.setState('check-box', mode === 'multiple');
    this.setState('parent', this.canExpand);
    this.setState('partial', partial);
    if (!disabled && this.#owner) this.tabIndex = tabStop ? 0 : -1;
    else if (this.hasAttribute('tabindex')) {
      this.removeAttribute('tabindex');
      if (this.matches(':focus')) this.blur();
    }
    if (['selected', 'disabled', 'hidden', 'expanded'].some((name) => changed.has(name))) this.#owner?.itemChanged();
    // Not for the first markup.
    if (changed.get('expanded') !== undefined) this.#owner?.itemExpanded(this);
  }

  // --- Input -----------------------------------------------------------------------------------

  /** The chevron works when it is pressed, not when it is clicked (OnExpandCollapseChevronPointerPressed). */
  #onPointerDown(e: PointerEvent): void {
    const hit = this.hit(e);
    if (hit === 'row') return;
    this.setState('control-pressed', true);
    const end = (): void => {
      this.setState('control-pressed', false);
      for (const type of ['pointerup', 'pointercancel']) window.removeEventListener(type, end, true);
    };
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, end, true);
    if (hit === 'chevron' && e.button === 0 && !this.isDisabled) this.expanded = !this.expanded;
  }

  /** Neither the chevron nor the check box takes focus from where it is. */
  #onMouseDown(e: MouseEvent): void {
    const onBox = e.composedPath().some((node) => node instanceof HTMLElement && node.classList.contains('check-box'));
    if (onBox || this.hit(e) === 'chevron') e.preventDefault();
  }

  #onChange(e: Event): void {
    this.#owner?.itemChecked(this, (e.target as WinCheckbox).checked);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-tree-view-item': WinTreeViewItem;
  }
}
