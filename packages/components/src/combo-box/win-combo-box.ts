import { html, nothing, type PropertyValues } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { outerBox } from '../base/layout-round.js';
import { movedSince } from '../base/moved.js';
import { WinElement, WinFormElement } from '../base/win-element.js';
import { comboBoxStyles } from './combo-box.styles.js';
import { WinComboBoxItem } from './win-combo-box-item.js';

/** Segoe Fluent Icons ChevronDown, the AnimatedIcon's FallbackIconSource. */
const CHEVRON_GLYPH = '\uE70D';
/** WinUI MaxDropDownHeight. */
const MAX_DROP_DOWN_HEIGHT = 504;
/** Keys typed within this many milliseconds extend one type-ahead search. */
const TYPE_AHEAD_MS = 1000;
/** ItemsPresenter Margin 0,4 plus the item's 2px margin: what to keep visible past an item. */
const LIST_INSET = 6;
/** ComboBoxPopupMaxNumberOfItems: how many items an editable combo box's list shows. */
const EDITABLE_MAX_ITEMS = 15;

/** What a commit or a revert returns to: an item, or a value typed by the user. */
interface Choice {
  item: WinComboBoxItem | null;
  custom: string | null;
}

/** Compares an item's text with typed text: case, accents and width do not count, as in WinUI. */
const sameText = (a: string, b: string): boolean => a.localeCompare(b, undefined, { sensitivity: 'base' }) === 0;

/** The detail of `textsubmitted`. */
export interface ComboBoxTextSubmittedDetail {
  /** What the user typed. */
  text: string;
}

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

/**
 * A WinUI ComboBox.
 *
 * @summary Picks one item from a drop-down list. The list opens over the box with the selected item lined up on it, as in Windows. With `editable`, the box is a text box: typing completes the text from the items, and text that matches none is the value. Exposed as a combobox with a listbox of options.
 *
 * @slot - `win-combo-box-item` elements.
 * @slot header - Rich header content; overrides the `header` attribute.
 * @slot description - Rich description content; overrides the `description` attribute.
 *
 * @csspart header - The header above the box.
 * @csspart base - The closed box (role combobox).
 * @csspart content - The selected item's text, or the placeholder.
 * @csspart chevron - The drop-down glyph.
 * @csspart input - With `editable`: the text box, shown while it has focus.
 * @csspart overlay - With `editable`: the button behind the glyph that opens and closes the list.
 * @csspart description - The description below the box.
 * @csspart listbox - The drop-down.
 *
 * @cssstate pressed - The box is being pressed.
 * @cssstate editing - With `editable`: the text box has focus.
 *
 * @fires input - The user chose a different item. With `editable`, also while typing, as the text matches another item.
 * @fires change - The user chose a different item. With `editable`, when the choice is committed: Enter, leaving the box, or closing the list.
 * @fires {CustomEvent<ComboBoxTextSubmittedDetail>} textsubmitted - With `editable`: the user committed text that matches no item (WinUI TextSubmitted). `detail`: `{ text }`. Cancelable: `preventDefault()` says that you handled it, by adding an item and selecting it, for example; otherwise the text becomes the value.
 * @fires open - The drop-down opened (WinUI DropDownOpened).
 * @fires close - The drop-down closed (WinUI DropDownClosed).
 */
export class WinComboBox extends WinFormElement {
  static override styles = [WinElement.styles, comboBoxStyles];
  static override shadowRootOptions: ShadowRootInit = { ...WinFormElement.shadowRootOptions, delegatesFocus: true };

  static override properties = {
    open: { type: Boolean, reflect: true },
    placeholder: { type: String, reflect: true },
    header: { type: String, reflect: true },
    description: { type: String, reflect: true },
    label: { type: String, reflect: true },
    required: { type: Boolean, reflect: true },
    editable: { type: Boolean, reflect: true },
    _hasHeaderSlot: { state: true, attribute: false },
    _hasDescriptionSlot: { state: true, attribute: false },
  };

  /** Whether the drop-down is showing (WinUI IsDropDownOpen). */
  declare open: boolean;
  /** Shown while nothing is selected (WinUI PlaceholderText). */
  declare placeholder: string | undefined;
  /** Text above the box (WinUI Header); it labels the combo box. */
  declare header: string | undefined;
  /** Text below the box (WinUI Description). */
  declare description: string | undefined;
  /** Accessible name when there is no visible header. */
  declare label: string | undefined;
  /** A selection is needed to submit the form. */
  declare required: boolean;
  /**
   * The box is a text box (WinUI IsEditable): typing completes the text from the items, and text that
   * matches none is the value. The list then opens below the box.
   */
  declare editable: boolean;
  declare private _hasHeaderSlot: boolean;
  declare private _hasDescriptionSlot: boolean;

  #selected: WinComboBoxItem | null = null;
  /** The selection was set by the user or by script, so `selected` attributes no longer decide it. */
  #dirty = false;
  /** A value or an index set before there was an item for it. */
  #pending: string | number | null = null;
  #typeAhead = '';
  #typeAheadTime = 0;
  #observer: MutationObserver | null = null;
  /** The drop-down's listeners are attached. */
  #shown = false;
  /** Whether it has moved since its popup was placed. */
  #moved: () => boolean = () => true;
  /** With `editable`: the value typed by the user when no item is selected (WinUI's custom value). */
  #custom: string | null = null;
  /** With `editable`: the item that typing or the arrows found, null for none, undefined before any. */
  #found: WinComboBoxItem | null | undefined = undefined;
  /** With `editable`: what Escape goes back to, the choice of the last commit. */
  #committed: Choice = { item: null, custom: null };
  /** With `editable`: the value when it was last committed, to know when to fire `change`. */
  #committedValue = '';
  /** With `editable`: the list closes with Escape, so it reverts instead of committing. */
  #cancelling = false;

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'value', 'selected-index'];
  }

  constructor() {
    super();
    this.open = false;
    this.required = false;
    this.editable = false;
    this._hasHeaderSlot = false;
    this._hasDescriptionSlot = false;
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('focusout', this.#onFocusOut);
  }

  /** The `win-combo-box-item` children, in order. */
  get items(): WinComboBoxItem[] {
    return [...this.children].filter((c): c is WinComboBoxItem => c instanceof WinComboBoxItem);
  }

  /** The selected item (WinUI SelectedItem), or null. */
  get selectedItem(): WinComboBoxItem | null {
    return this.#selected;
  }

  /**
   * The text the box shows: the selected item's, or with `editable` the value typed by the user
   * (WinUI Text). Setting it selects the item with that text; with `editable`, other text becomes
   * the value.
   */
  get text(): string {
    return this.#selected?.label ?? this.#custom ?? '';
  }
  set text(text: string) {
    const t = text == null ? '' : String(text);
    const item = this.items.find((i) => sameText(i.label.trimStart(), t)) ?? null;
    this.#dirty = true;
    this.#pending = null;
    if (item || t === '') this.#setSelected(item);
    else if (this.editable && t.trim() !== '') this.#setSelected(null, t);
    this.#remember();
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    if ((name !== 'value' && name !== 'selected-index') || old === value) return;
    this.#dirty = false;
    this.#pending = null;
    this.#syncFromItems();
  }

  /**
   * Index of the selected item, -1 for none (WinUI SelectedIndex). The attribute is the one to start with.
   * @attr selected-index
   */
  get selectedIndex(): number {
    return this.#selected ? this.items.indexOf(this.#selected) : -1;
  }
  set selectedIndex(index: number) {
    const item = this.items[index] ?? null;
    this.#dirty = true;
    this.#pending = item || !(index >= 0) ? null : index;
    this.#setSelected(item);
  }

  /**
   * The selected item's value, '' for none. Setting it selects the item with that value. The attribute is
   * the one to start with, and an item with `selected` counts for more.
   * @attr value
   */
  get value(): string {
    return this.#selected?.value ?? this.#custom ?? '';
  }
  set value(value: string) {
    const v = value == null ? '' : String(value);
    const item = this.items.find((i) => i.value === v) ?? null;
    this.#dirty = true;
    // Frameworks can set the value before the items exist: apply it when they arrive. An editable
    // box shows it as typed text until then.
    this.#pending = item || v === '' ? null : v;
    this.#setSelected(item, !item && this.editable && v !== '' ? v : null);
    this.#remember();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(this.#syncFromItems);
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['selected', 'value', 'disabled', 'hidden'],
    });
    this.#syncFromItems();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    if (this.open) {
      this.open = false;
      this.#hide();
    }
  }

  override render() {
    const showHeader = this._hasHeaderSlot || !!this.header;
    const showDescription = this._hasDescriptionSlot || !!this.description;
    const disabled = this.isDisabled;
    const editable = this.editable;
    const text = this.text;
    const hostDescription = this.hostDescription();
    // The box is the combobox, or with `editable` its text box.
    const labelledBy = showHeader ? 'header' : nothing;
    const label = ifDefined(showHeader ? undefined : this.label || this.hostLabel());
    const describedBy =
      [showDescription && 'description', hostDescription && 'host-description'].filter(Boolean).join(' ') || nothing;
    return html`<div part="header" class="header" id="header" ?hidden=${!showHeader}>
        <slot name="header" @slotchange=${this.#onHeaderSlotChange}>${this.header ?? ''}</slot>
      </div>
      <div class="field">
        <div
          part="base"
          class="base"
          role=${editable ? nothing : 'combobox'}
          tabindex=${disabled || editable ? nothing : '0'}
          aria-expanded=${editable ? nothing : this.open ? 'true' : 'false'}
          aria-haspopup=${editable ? nothing : 'listbox'}
          aria-controls=${editable ? nothing : 'listbox'}
          aria-labelledby=${editable ? nothing : labelledBy}
          aria-label=${editable ? nothing : label}
          aria-describedby=${editable ? nothing : describedBy}
          aria-disabled=${!editable && disabled ? 'true' : nothing}
          aria-required=${!editable && this.required ? 'true' : nothing}
          @pointerdown=${this.#onPointerDown}
          @click=${this.#onBaseClick}
        >
          <span class="pill"></span>
          ${editable
            ? html`<input
                part="input"
                class="input"
                role="combobox"
                dir="auto"
                autocomplete="off"
                spellcheck="false"
                aria-autocomplete="both"
                aria-expanded=${this.open ? 'true' : 'false'}
                aria-controls="listbox"
                aria-labelledby=${labelledBy}
                aria-label=${label}
                aria-describedby=${describedBy}
                aria-required=${this.required ? 'true' : nothing}
                placeholder=${this.placeholder || nothing}
                ?disabled=${disabled}
                @input=${this.#onTextInput}
                @compositionend=${this.#onCompositionEnd}
                @focus=${this.#onTextFocus}
                @blur=${this.#onTextBlur}
                @pointerdown=${this.#onTextPointerDown}
                @mouseup=${this.#onTextMouseUp}
              />`
            : nothing}
          <span part="content" class="content">
            ${this.items.map((i) => html`<span class="sizer" aria-hidden="true">${i.label}</span>`)}
            ${this.placeholder ? html`<span class="sizer" aria-hidden="true">${this.placeholder}</span>` : nothing}
            ${text ? html`<span class="value" aria-hidden=${editable ? 'true' : nothing}>${text}</span>` : nothing}
            ${!text || editable
              ? html`<span class="placeholder ${text ? 'behind' : ''}" aria-hidden=${editable ? 'true' : nothing}
                  >${this.placeholder ?? ''}</span
                >`
              : nothing}
          </span>
          ${editable ? html`<span part="overlay" class="overlay" aria-hidden="true"></span>` : nothing}
          <span part="chevron" class="chevron" aria-hidden="true">${CHEVRON_GLYPH}</span>
        </div>
        <span class="focus-ring"></span>
      </div>
      <div part="description" class="description" id="description" ?hidden=${!showDescription}>
        <slot name="description" @slotchange=${this.#onDescriptionSlotChange}>${this.description ?? ''}</slot>
      </div>
      ${hostDescription ? html`<span id="host-description" hidden>${hostDescription}</span>` : nothing}
      <div
        part="listbox"
        class="popup ${this.open ? 'open' : ''}"
        id="listbox"
        role="listbox"
        popover="manual"
        @pointerdown=${this.#onListPointerDown}
        @click=${this.#onListClick}
      >
        <slot @slotchange=${this.#syncFromItems}></slot>
      </div>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (this.open && (this.isDisabled || !this.isConnected)) this.open = false;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.#syncForm();
    if (changed.has('editable') && changed.get('editable') !== undefined) {
      if (!this.editable && this.#custom !== null) this.#setSelected(null);
      this.setState('editing', false);
      this.#remember();
    }
    // The text box shows the choice, except while the user types in it.
    const input = this.#input;
    if (input && !this.#editing && input.value !== this.text) input.value = this.text;
    if (changed.has('open') && (changed.get('open') !== undefined || this.open)) {
      if (this.open) this.#show();
      else this.#hide();
    }
  }

  formResetCallback(): void {
    this.#dirty = false;
    this.#pending = null;
    this.#setSelected(this.#defaultItem());
    this.#remember();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  // --- Selection --------------------------------------------------------------

  #find(wanted: string | number, items: WinComboBoxItem[]): WinComboBoxItem | null {
    return (typeof wanted === 'number' ? items[wanted] : items.find((i) => i.value === wanted)) ?? null;
  }

  /** The item a reset returns to: the last one with `selected`, or else what the attributes say. */
  #defaultItem(items = this.items): WinComboBoxItem | null {
    for (let i = items.length - 1; i >= 0; i--) if (items[i].defaultSelected) return items[i];
    const value = this.getAttribute('value');
    if (value !== null) return this.#find(value, items);
    const index = this.getAttribute('selected-index');
    return index === null ? null : this.#find(Number(index), items);
  }

  #enabledItems(): WinComboBoxItem[] {
    return this.items.filter((i) => !i.disabled && !i.hidden);
  }

  /** Select `item`, or none; with `editable` and no item, `custom` is the value typed by the user. */
  #setSelected(item: WinComboBoxItem | null, custom: string | null = null): void {
    this.#selected = item;
    this.#custom = item || !this.editable ? null : custom;
    this.#highlight(item);
    this.#syncForm();
    this.requestUpdate();
  }

  /** Shows `item` as the selected one in the list; while the user types, that can be none. */
  #highlight(item: WinComboBoxItem | null): void {
    for (const i of this.items) i.selected = i === item;
    // The options are in another tree than the text box, where an id does not reach.
    const input = this.#input;
    if (input && 'ariaActiveDescendantElement' in input) input.ariaActiveDescendantElement = this.open ? item : null;
  }

  // Items were added, removed, renamed or had `selected` toggled.
  #syncFromItems = (): void => {
    const items = this.items;
    let next = this.#selected && items.includes(this.#selected) ? this.#selected : null;
    if (this.#pending !== null) {
      const match = this.#find(this.#pending, items);
      if (match) {
        next = match;
        this.#pending = null;
      }
    } else if (!this.#dirty) {
      next = this.#defaultItem(items);
    }
    if (next === this.#selected && !next) {
      // Nothing to select: keep the value typed by the user, if any.
      this.#syncForm();
      this.requestUpdate();
      return;
    }
    this.#setSelected(next);
    if (!this.#editing) this.#remember();
  };

  /** Select `item` as the user's choice, firing input and change when it differs. */
  #commit(item: WinComboBoxItem | null | undefined): void {
    if (!item) return;
    this.#dirty = true;
    this.#pending = null;
    if (item === this.#selected) return;
    this.#setSelected(item);
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  #syncForm(): void {
    const selected = this.#selected;
    this.internals.setFormValue(selected ? selected.value : this.#custom);
    const anchor = (this.editable ? this.#input : this.#base) ?? undefined;
    if (this.required && !selected && !this.#custom) {
      const message = this.editable ? 'Choose or type a value.' : 'Select an item in the list.';
      this.internals.setValidity({ valueMissing: true }, message, anchor);
    } else this.internals.setValidity({});
  }

  // --- Editable ---------------------------------------------------------------

  get #input(): HTMLInputElement | null {
    return this.renderRoot?.querySelector<HTMLInputElement>('.input') ?? null;
  }

  get #editing(): boolean {
    const input = this.#input;
    return !!input && (this.renderRoot as ShadowRoot).activeElement === input;
  }

  /** The choice is committed as it stands: Escape will come back to it, and `change` waits for another. */
  #remember(): void {
    this.#committed = { item: this.#selected, custom: this.#custom };
    this.#committedValue = this.value;
    this.#found = undefined;
  }

  /** Fires `input` if the value is no longer `before`. */
  #inputIfChanged(before: string): void {
    if (this.value !== before) this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  }

  /** Puts `text` in the text box, all of it selected while it has focus. */
  #setText(text: string): void {
    const input = this.#input;
    if (!input) return;
    input.value = text;
    if (this.#editing) input.select();
  }

  /**
   * WinUI's ProcessSearch: the first item whose text starts with what was typed is selected, and its
   * text completes the typing, the completion selected. Deleting only finds an item with that text.
   */
  #search(complete: boolean): void {
    const input = this.#input;
    if (!input) return;
    const typed = input.value;
    let found: WinComboBoxItem | null = null;
    if (typed !== '') {
      const items = this.#enabledItems();
      if (complete) {
        found =
          items.find((i) => {
            const label = i.label.trimStart();
            return label.length >= typed.length && sameText(label.slice(0, typed.length), typed);
          }) ?? null;
        if (found && found.label.trimStart() !== typed) {
          const caret = input.selectionStart ?? typed.length;
          const label = found.label.trimStart();
          input.value = label;
          input.setSelectionRange(caret, label.length, 'backward');
        }
      } else {
        found = items.find((i) => sameText(i.label.trimStart(), typed)) ?? null;
      }
    }
    this.#found = found;
    const before = this.value;
    if (found && found !== this.#selected) {
      this.#selected = found;
      this.#custom = null;
      this.#syncForm();
      this.requestUpdate();
    }
    if (this.open) {
      this.#highlight(found);
      if (found) this.#reveal(found);
    }
    this.#inputIfChanged(before);
  }

  /**
   * WinUI's CommitRevertEditableSearch. Reverting goes back to the last commit. Committing selects
   * what typing found; text that matches nothing goes to `textsubmitted`, and unless that is handled
   * it becomes the value.
   */
  #commitText(revert: boolean): void {
    const before = this.value;
    if (revert) {
      this.#setSelected(this.#committed.item, this.#committed.custom);
    } else if (this.#found) {
      this.#setSelected(this.#found);
    } else if (this.#found === null) {
      const text = this.#input?.value ?? '';
      const same = !this.#selected && this.#custom !== null && sameText(this.#custom, text);
      if (text.trim() !== '' && !same) {
        const detail: ComboBoxTextSubmittedDetail = { text };
        const submitted = new CustomEvent('textsubmitted', { detail, bubbles: true, cancelable: true });
        if (this.dispatchEvent(submitted)) {
          const match = this.items.find((i) => !i.hidden && sameText(i.label.trimStart(), text)) ?? null;
          this.#setSelected(match, match ? null : text);
        }
      }
    }
    this.#dirty = true;
    this.#pending = null;
    this.#highlight(this.#selected);
    this.#setText(this.text);
    this.#inputIfChanged(before);
    const changed = this.value !== this.#committedValue;
    this.#remember();
    if (changed && !revert) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  #onTextInput = (e: InputEvent): void => {
    // The text box's own input event would leave the element as ours.
    e.stopPropagation();
    if (e.isComposing) return;
    this.#search((e.inputType || 'insertText').startsWith('insert'));
  };

  #onCompositionEnd = (): void => {
    this.#search(true);
  };

  #onTextFocus = (): void => {
    this.setState('editing', true);
    this.#input?.select();
  };

  /** A click that gives the text box focus selects all of it, as in WinUI, and places no caret. */
  #selectOnUp = false;

  #onTextPointerDown = (): void => {
    this.#selectOnUp = !this.#editing;
  };

  #onTextMouseUp = (e: MouseEvent): void => {
    if (!this.#selectOnUp) return;
    this.#selectOnUp = false;
    e.preventDefault();
    this.#input?.select();
  };

  #onTextBlur = (): void => {
    this.setState('editing', false);
    if (!this.open) this.#commitText(false);
  };

  /** Clicks in the list do not take the focus from the text box. */
  #onListPointerDown = (e: PointerEvent): void => {
    if (this.editable) e.preventDefault();
  };

  /*
   * WinUI's keys for the text box. Closed: Up, Down and F4 open, Enter commits, Escape reverts. Open:
   * Up and Down select the next item and put its text in the box, Enter, F4 and Alt+Up close and
   * commit, Escape closes and reverts. Home, End, Left and Right stay the text box's.
   */
  #onEditableKeyDown(e: KeyboardEvent): void {
    if (!this.open) {
      switch (e.key) {
        case 'ArrowDown':
        case 'ArrowUp':
        case 'F4':
          this.open = true;
          break;
        case 'Enter':
          this.#commitText(false);
          break;
        case 'Escape':
          // Nothing to revert: let Escape reach the page, a dialog for one.
          if (this.#found === undefined) return;
          this.#commitText(true);
          break;
        default:
          return;
      }
      e.preventDefault();
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (e.altKey) this.open = false;
        else this.#arrow(e.key === 'ArrowDown' ? 1 : -1);
        break;
      case 'Enter':
      case 'F4':
        this.open = false;
        break;
      case 'Escape':
        this.#cancelling = true;
        this.open = false;
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  /** The arrows in the open list: from what typing found, or else the selection, to the next item. */
  #arrow(delta: number): void {
    const enabled = this.#enabledItems();
    if (enabled.length === 0) return;
    const from = this.#found !== undefined ? this.#found : this.#selected;
    const at = from ? enabled.indexOf(from) : -1;
    const next = enabled[Math.min(Math.max(at + delta, 0), enabled.length - 1)];
    const before = this.value;
    this.#found = next;
    this.#selected = next;
    this.#custom = null;
    this.#highlight(next);
    this.#reveal(next);
    this.#setText(next.label.trimStart());
    this.#syncForm();
    this.requestUpdate();
    this.#inputIfChanged(before);
  }

  // --- Drop-down --------------------------------------------------------------

  get #base(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.base') ?? null;
  }

  get #popup(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.popup') ?? null;
  }

  /** The item that has focus, if focus is inside the drop-down. */
  #focusedItem(): WinComboBoxItem | null {
    const active = (this.getRootNode() as Document | ShadowRoot).activeElement;
    return active instanceof WinComboBoxItem && this.items.includes(active) ? active : null;
  }

  /** Close, handing focus back to the box if it was in the list. */
  #close(): void {
    if (!this.open) return;
    const restore = this.#focusedItem() !== null;
    this.open = false;
    if (restore) this.#base?.focus({ preventScroll: true });
  }

  #show(): void {
    const popup = this.#popup;
    if (!popup || this.#shown) return;
    this.#shown = true;
    if (supportsPopover && !popup.matches(':popover-open')) popup.showPopover();
    this.#cancelling = false;
    if (this.editable) this.#positionBelow();
    else this.#position();
    this.#moved = movedSince(this.#base);
    document.addEventListener('pointerdown', this.#onOutsidePointerDown, true);
    document.addEventListener('scroll', this.#onScroll, true);
    window.addEventListener('resize', this.#onViewportChange);
    window.addEventListener('blur', this.#onViewportChange);
    if (this.editable) {
      // The focus stays in the text box, where the user types.
      this.#highlight(this.#found !== undefined ? this.#found : this.#selected);
      if (!this.#editing) this.#input?.focus({ preventScroll: true });
    } else {
      // WinUI's OnOpen: with nothing selected, the first item looks selected and has the focus
      // (OverrideSelectedIndexForVisualStates); the value changes only when it is chosen.
      const enabled = this.#enabledItems();
      const target = this.#selected && enabled.includes(this.#selected) ? this.#selected : enabled[0];
      if (target) this.#highlight(target);
      target?.focus({ preventScroll: true });
    }
    this.dispatchEvent(new Event('open'));
  }

  #hide(): void {
    if (!this.#shown) return;
    this.#shown = false;
    document.removeEventListener('pointerdown', this.#onOutsidePointerDown, true);
    document.removeEventListener('scroll', this.#onScroll, true);
    window.removeEventListener('resize', this.#onViewportChange);
    window.removeEventListener('blur', this.#onViewportChange);
    const popup = this.#popup;
    if (popup && supportsPopover && popup.matches(':popover-open')) popup.hidePopover();
    if (this.#focusedItem()) this.#base?.focus({ preventScroll: true });
    this.setState('open-down', false);
    this.setState('open-up', false);
    if (this.editable) {
      // WinUI's OnClose: closing commits, unless it was Escape.
      this.#commitText(this.#cancelling);
      this.#cancelling = false;
    } else {
      // ClearSelectedIndexOverrideForVisualStates: the choice looks selected again.
      this.#highlight(this.#selected);
    }
    this.dispatchEvent(new Event('close'));
  }

  /**
   * Windows places the list so the selected item (else the first) sits over the box,
   * then keeps it on screen. The list scrolls to centre that item when it is too long.
   */
  #position(): void {
    const popup = this.#popup;
    const base = this.#base;
    if (!popup || !base) return;
    const box = base.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const { marginX, marginY } = outerBox(popup);
    popup.style.minWidth = `${box.width - marginX}px`;
    popup.style.maxHeight = `${Math.min(MAX_DROP_DOWN_HEIGHT, vh) - marginY}px`;
    popup.style.left = '0px';
    popup.style.top = '0px';

    const enabled = this.#enabledItems();
    const anchor = this.#selected && !this.#selected.hidden ? this.#selected : (enabled[0] ?? null);
    const rect = outerBox(popup);
    let anchorTop = 0;
    let anchorHeight = 0;
    if (anchor) {
      const a = anchor.getBoundingClientRect();
      popup.scrollTop = a.top - rect.top + popup.scrollTop - (rect.height - a.height) / 2;
      const b = anchor.getBoundingClientRect();
      anchorTop = b.top - rect.top;
      anchorHeight = b.height;
    }

    let top = anchor ? box.top + box.height / 2 - (anchorTop + anchorHeight / 2) : box.bottom;
    top = Math.max(0, Math.min(top, vh - rect.height));
    const rtl = getComputedStyle(this).direction === 'rtl';
    let left = rtl ? box.right - rect.width : box.left;
    left = Math.max(0, Math.min(left, vw - rect.width));
    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
    // SplitOpenThemeAnimation: unfold from the anchor's band.
    popup.style.setProperty('--_split-top', `${anchorTop}px`);
    popup.style.setProperty('--_split-bottom', `${Math.max(0, rect.height - anchorTop - anchorHeight)}px`);
  }

  /**
   * WinUI's GetEditableComboBoxPopupLayout: an editable box's list opens right below it, as wide as
   * the box at least and up to 15 items tall, or above it when only there is room. The corners
   * where they meet are square (ComboBoxHelper::UpdateCornerRadius).
   */
  #positionBelow(): void {
    const popup = this.#popup;
    const base = this.#base;
    if (!popup || !base) return;
    const box = base.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    popup.style.minWidth = `${box.width - outerBox(popup).marginX}px`;
    popup.style.maxHeight = '';
    popup.style.left = '0px';
    popup.style.top = '0px';
    const p = outerBox(popup);
    let height = p.height;
    const shown = this.items.filter((i) => !i.hidden);
    if (shown.length > EDITABLE_MAX_ITEMS) {
      const last = shown[EDITABLE_MAX_ITEMS - 1].getBoundingClientRect();
      const style = getComputedStyle(popup);
      const border = (parseFloat(style.borderBottomWidth) || 0) + (parseFloat(style.marginBottom) || 0);
      height = Math.min(height, last.bottom - p.top + popup.scrollTop + LIST_INSET + border);
    }
    // PopupBorder Margin 0,-0.5,0,-1 puts the list half a DIP under the box, which is drawn over it.
    // Here the list starts at the box's edge, with half its border there (see the styles).
    let top = box.bottom;
    const up = top + height > vh && box.top - height >= 0;
    if (up) top = box.top - height;
    else height = Math.min(height, vh - top);
    popup.classList.toggle('up', up);
    popup.classList.toggle('down', !up);
    popup.style.maxHeight = `${Math.max(0, height - outerBox(popup).marginY)}px`;
    const { width } = outerBox(popup);
    const rtl = getComputedStyle(this).direction === 'rtl';
    let left = rtl ? box.right - width : box.left;
    left = Math.max(0, Math.min(left, vw - width));
    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
    this.setState('open-down', !up);
    this.setState('open-up', up);
    // Unfold from the box's edge.
    popup.style.setProperty('--_split-top', up ? `${height}px` : '0px');
    popup.style.setProperty('--_split-bottom', up ? '0px' : `${height}px`);
    const highlighted = this.#found !== undefined ? this.#found : this.#selected;
    if (highlighted) this.#reveal(highlighted);
  }

  /** Scroll the list just enough to show `item`. */
  #reveal(item: WinComboBoxItem): void {
    const popup = this.#popup;
    if (!popup) return;
    const p = popup.getBoundingClientRect();
    const r = item.getBoundingClientRect();
    if (r.top < p.top + LIST_INSET) popup.scrollTop -= p.top + LIST_INSET - r.top;
    else if (r.bottom > p.bottom - LIST_INSET) popup.scrollTop += r.bottom - (p.bottom - LIST_INSET);
  }

  /** Keyboard focus in the open list; the item looks selected, as WinUI's PopupKeyDown shows it. */
  #focusItem(item: WinComboBoxItem | null | undefined): void {
    if (!item) return;
    this.#highlight(item);
    item.focus({ preventScroll: true });
    this.#reveal(item);
  }

  /** How many items fit in the list, for Page Up / Page Down. */
  #pageSize(): number {
    const popup = this.#popup;
    const first = this.#enabledItems()[0];
    if (!popup || !first) return 1;
    const pitch = first.getBoundingClientRect().height + 4;
    return Math.max(1, Math.floor((popup.clientHeight - 8) / pitch));
  }

  // --- Events -----------------------------------------------------------------

  #onPointerDown = (e: PointerEvent): void => {
    if (this.isDisabled || e.button !== 0) return;
    // With `editable`, only the overlay behind the glyph is pressed; the rest is the text box's.
    const state = this.editable ? 'overlay-pressed' : 'pressed';
    if (this.editable) {
      if (!this.#onOverlay(e)) return;
      // The focus goes to the text box, as WinUI moves it there from the combo box.
      e.preventDefault();
      this.#input?.focus({ preventScroll: true });
    }
    this.setState(state, true);
    const release = (): void => {
      this.setState(state, false);
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
  };

  #onBaseClick = (e: MouseEvent): void => {
    if (this.isDisabled) return;
    if (this.editable && !this.#onOverlay(e)) return;
    if (this.open) this.#close();
    else this.open = true;
  };

  /** The event is on the overlay behind the glyph, which opens and closes an editable box's list. */
  #onOverlay(e: Event): boolean {
    return e.composedPath().some((n) => n instanceof HTMLElement && (n.classList.contains('overlay') || n.classList.contains('chevron')));
  }

  #onListClick = (e: MouseEvent): void => {
    const item = e.composedPath().find((n): n is WinComboBoxItem => n instanceof WinComboBoxItem);
    if (!item || item.disabled || !this.items.includes(item)) return;
    if (this.editable) {
      // Closing commits what was found.
      this.#found = item;
      this.open = false;
      return;
    }
    this.#commit(item);
    this.#close();
  };

  #onOutsidePointerDown = (e: PointerEvent): void => {
    if (!e.composedPath().includes(this)) this.#close();
  };

  // Scrolling the page would leave the list behind: close it, as WinUI does when its window moves.
  #onScroll = (e: Event): void => {
    if (!e.composedPath().includes(this) && this.#moved()) this.#close();
  };

  #onViewportChange = (): void => {
    this.#close();
  };

  #onFocusOut = (e: FocusEvent): void => {
    if (!this.open) return;
    const next = e.relatedTarget as Node | null;
    if (next && this.contains(next)) return;
    this.open = false;
  };

  /*
   * Closed: Up/Down, Home/End and typing change the selection in place; Alt+Down, F4,
   * Enter and Space open. Open: the arrows, Page Up/Down and Home/End move focus, Enter
   * and Space choose, Escape, F4 and Alt+Up close without choosing.
   */
  #onKeyDown = (e: KeyboardEvent): void => {
    if (this.isDisabled || e.ctrlKey || e.metaKey) return;
    if (this.editable) {
      this.#onEditableKeyDown(e);
      return;
    }
    const enabled = this.#enabledItems();
    const searching = e.key === ' ' && this.#typeAhead !== '' && performance.now() - this.#typeAheadTime < TYPE_AHEAD_MS;

    if (!this.open) {
      if (searching || (e.key.length === 1 && e.key !== ' ' && !e.altKey)) {
        this.#commit(this.#match(e.key, this.#selected));
      } else {
        switch (e.key) {
          case 'ArrowDown':
          case 'ArrowUp':
            if (e.altKey) this.open = true;
            else this.#commit(this.#step(enabled, this.#selected, e.key === 'ArrowDown' ? 1 : -1));
            break;
          case 'Home':
            this.#commit(enabled[0]);
            break;
          case 'End':
            this.#commit(enabled[enabled.length - 1]);
            break;
          case 'F4':
          case 'Enter':
          case ' ':
            this.open = true;
            break;
          default:
            return;
        }
      }
      e.preventDefault();
      return;
    }

    const current = this.#focusedItem();
    if (searching || (e.key.length === 1 && e.key !== ' ' && !e.altKey)) {
      this.#focusItem(this.#match(e.key, current));
      e.preventDefault();
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (e.altKey) this.#close();
        else this.#focusItem(this.#step(enabled, current, e.key === 'ArrowDown' ? 1 : -1));
        break;
      case 'PageDown':
      case 'PageUp':
        this.#focusItem(this.#step(enabled, current, (e.key === 'PageDown' ? 1 : -1) * this.#pageSize()));
        break;
      case 'Home':
        this.#focusItem(enabled[0]);
        break;
      case 'End':
        this.#focusItem(enabled[enabled.length - 1]);
        break;
      case 'Enter':
      case ' ':
        if (current && !current.disabled) this.#commit(current);
        this.#close();
        break;
      case 'Escape':
      case 'F4':
        this.#close();
        break;
      case 'Tab':
        // Close and let Tab move on from the box.
        this.#close();
        return;
      default:
        return;
    }
    e.preventDefault();
  };

  /** The enabled item `delta` places from `from`, clamped to the ends (no wrap). */
  #step(enabled: WinComboBoxItem[], from: WinComboBoxItem | null, delta: number): WinComboBoxItem | undefined {
    if (enabled.length === 0) return undefined;
    const i = from ? enabled.indexOf(from) : -1;
    if (i < 0) return delta > 0 ? enabled[0] : enabled[enabled.length - 1];
    return enabled[Math.min(Math.max(i + delta, 0), enabled.length - 1)];
  }

  /**
   * Type-ahead: keys typed in quick succession search item text by prefix. Repeating one
   * letter cycles through the items that start with it.
   */
  #match(key: string, from: WinComboBoxItem | null): WinComboBoxItem | undefined {
    const now = performance.now();
    this.#typeAhead = now - this.#typeAheadTime > TYPE_AHEAD_MS ? key : this.#typeAhead + key;
    this.#typeAheadTime = now;
    const query = this.#typeAhead.toLowerCase();
    const cycling = [...query].every((c) => c === query[0]);
    const needle = cycling ? query[0] : query;
    const enabled = this.#enabledItems();
    const at = from ? enabled.indexOf(from) : -1;
    const begin = at < 0 ? 0 : at + (cycling ? 1 : 0);
    for (let k = 0; k < enabled.length; k++) {
      const item = enabled[(begin + k) % enabled.length];
      if (item.label.toLowerCase().startsWith(needle)) return item;
    }
    return undefined;
  }

  #onHeaderSlotChange(e: Event): void {
    this._hasHeaderSlot = (e.target as HTMLSlotElement).assignedNodes().length > 0;
  }

  #onDescriptionSlotChange(e: Event): void {
    this._hasDescriptionSlot = (e.target as HTMLSlotElement).assignedNodes().length > 0;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-combo-box': WinComboBox;
  }
}
