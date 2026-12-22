import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { WinTextControl, type InputAria } from '../text-box/text-control-base.js';
import { autoSuggestBoxStyles } from './auto-suggest-box.styles.js';
import { WinAutoSuggestBoxItem } from './win-auto-suggest-box-item.js';

/** `textchanged` is raised this long after the last change (AutoSuggestBox_Partial.cpp). */
const TEXT_CHANGED_MS = 150;

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

/**
 * Why the text changed: the user edited it, the arrow keys or a click put a suggestion in the
 * box, or the box went back to what the user had typed.
 */
export type AutoSuggestBoxTextChangeReason = 'user-input' | 'suggestion-chosen' | 'programmatic';

export interface AutoSuggestBoxTextChangedDetail {
  reason: AutoSuggestBoxTextChangeReason;
  text: string;
}

export interface AutoSuggestBoxSuggestionChosenDetail {
  /** The entry of `itemsSource`, or the item's `data`. */
  suggestion: unknown;
  item: WinAutoSuggestBoxItem;
}

export interface AutoSuggestBoxQuerySubmittedDetail {
  queryText: string;
  /** The suggestion that was chosen, as in `suggestionchosen`; null when the user searched for the text itself. */
  chosenSuggestion: unknown;
  item: WinAutoSuggestBoxItem | null;
}

/**
 * A WinUI AutoSuggestBox.
 *
 * @summary A text box that suggests what to enter as the user types. It does not filter: listen for `textchanged` and set `itemsSource`, or change its `win-auto-suggest-box-item` children. Exposed as a combobox with a list of options.
 *
 * @slot - `win-auto-suggest-box-item` elements, instead of `itemsSource`.
 * @slot query-icon - A 12px icon for the search button, when a glyph from `query-icon` will not do (WinUI's QueryIcon).
 * @slot header - Rich header content; overrides the `header` attribute.
 * @slot description - Rich description content; overrides the `description` attribute.
 *
 * @csspart header - The header label above the box.
 * @csspart base - The box: fill, border and focus underline.
 * @csspart input - The native `<input>`.
 * @csspart placeholder - The placeholder text, drawn over the empty input as WinUI does.
 * @csspart clear-button - The delete button shown while focused and not empty.
 * @csspart query-button - The search button.
 * @csspart popup - The surface around the suggestions.
 * @csspart listbox - The suggestions, which scroll when there are many.
 * @csspart description - The description below the box.
 *
 * @cssstate list-below - The suggestions are open under the box.
 * @cssstate list-above - The suggestions are open over the box.
 *
 * @fires input - The text changed, also when a suggestion was put in the box.
 * @fires change - The text was committed: on submit, on blur after a change, or with the clear button.
 * @fires {CustomEvent<AutoSuggestBoxTextChangedDetail>} textchanged - 150 ms after the last change of the text (WinUI TextChanged); `detail` is `{ reason, text }`. Look up suggestions when `reason` is `user-input`. Not raised when a script sets `value`.
 * @fires {CustomEvent<AutoSuggestBoxSuggestionChosenDetail>} suggestionchosen - The arrow keys moved to a suggestion, or one was clicked (WinUI SuggestionChosen); `detail` is `{ suggestion, item }`.
 * @fires {CustomEvent<AutoSuggestBoxQuerySubmittedDetail>} querysubmitted - The user pressed Enter, the search button or a suggestion (WinUI QuerySubmitted); `detail` is `{ queryText, chosenSuggestion, item }`.
 * @fires open - The suggestions opened.
 * @fires close - The suggestions closed.
 */
export class WinAutoSuggestBox extends WinTextControl {
  static override styles = [WinTextControl.styles, autoSuggestBoxStyles];

  static override properties: PropertyDeclarations = {
    value: { type: String },
    open: { type: Boolean, reflect: true },
    queryIcon: { type: String, reflect: true, attribute: 'query-icon' },
    queryLabel: { type: String, reflect: true, attribute: 'query-label' },
    textMemberPath: { type: String, reflect: true, attribute: 'text-member-path' },
    itemsSource: { attribute: false },
    updateTextOnSelect: { attribute: false },
    _hasQuerySlot: { state: true, attribute: false },
  };

  /**
   * The text (WinUI Text). The `value` attribute sets it and is what a form reset returns
   * to; typing changes the property only, as on `<input>`.
   */
  declare value: string;
  /**
   * Whether the suggestions are showing (WinUI IsSuggestionListOpen). They open by themselves
   * as the user types, and never when there are none. Opening them moves focus to the box.
   */
  declare open: boolean;
  /** A glyph of the icon font for the search button, for example `\uE721`. Without an icon there is no button. */
  declare queryIcon: string | undefined;
  /** The search button's accessible name. */
  declare queryLabel: string;
  /** The suggestions: texts, or objects with a `textMemberPath` (WinUI ItemsSource). */
  declare itemsSource: readonly unknown[] | undefined;
  /** The property of an object in `itemsSource` that has its text, for example `name` or `address.city`. */
  declare textMemberPath: string | undefined;
  /** Whether a suggestion goes into the box when the arrow keys are on it or it is clicked. */
  declare updateTextOnSelect: boolean;
  declare private _hasQuerySlot: boolean;

  #selected: WinAutoSuggestBoxItem | null = null;
  /** What the user typed, to go back to from the suggestions. */
  #typed = '';
  /** The text at the last `change` event or focus, and whether the user changed it since. */
  #committed = '';
  #edited = false;
  /** New suggestions may open the list: after typing or focus, until the user submits or closes it. */
  #expecting = false;
  #windowLeft = false;
  #timer = 0;
  #reason: AutoSuggestBoxTextChangeReason = 'user-input';
  #shown = false;
  #observer: MutationObserver | null = null;

  constructor() {
    super();
    this.value = '';
    this.open = false;
    this.queryLabel = 'Search';
    this.updateTextOnSelect = true;
    this._hasQuerySlot = false;
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
  }

  /** The value a form reset returns to: the `value` attribute. */
  get defaultValue(): string {
    return this.getAttribute('value') ?? '';
  }
  set defaultValue(value: string) {
    this.setAttribute('value', value);
  }

  /** The suggestions in the list, first to last. */
  get items(): WinAutoSuggestBoxItem[] {
    const rows = this.#list?.querySelectorAll<WinAutoSuggestBoxItem>('win-auto-suggest-box-item') ?? [];
    return [...this.#children, ...rows];
  }

  get #children(): WinAutoSuggestBoxItem[] {
    return [...this.children].filter((c): c is WinAutoSuggestBoxItem => c instanceof WinAutoSuggestBoxItem && !c.hidden);
  }

  /** Like `items.length > 0`, and right before the first render of a new `itemsSource` too. */
  get #hasItems(): boolean {
    return this.#children.length > 0 || !!this.itemsSource?.length;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#observer ??= new MutationObserver(this.#onChildrenChange);
    this.#observer.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#observer?.disconnect();
    clearTimeout(this.#timer);
    this.#expecting = false;
    this.open = false;
    this.#hide();
  }

  // --- The text ---------------------------------------------------------------

  protected get text(): string {
    return this.value;
  }
  protected set text(value: string) {
    this.value = value;
  }

  // The browser's own suggestions would cover these.
  protected override get defaultAutocomplete(): AutoFill {
    return 'off';
  }

  protected override inputAria(): InputAria {
    return {
      role: 'combobox',
      autocomplete: 'list',
      expanded: this.open ? 'true' : 'false',
      controls: 'listbox',
      enterKeyHint: this.#hasQueryIcon ? 'search' : undefined,
    };
  }

  get #hasQueryIcon(): boolean {
    return !!this.queryIcon || this._hasQuerySlot;
  }

  protected override renderTrailing(): unknown {
    return html`<button
      part="query-button"
      class="inner-button always query"
      type="button"
      tabindex="-1"
      aria-label=${this.queryLabel}
      ?hidden=${!this.#hasQueryIcon}
      ?disabled=${this.isDisabled}
      @pointerdown=${this.keepFocus}
      @mousedown=${this.keepFocus}
      @click=${this.#onQueryClick}
    >
      <span class="inner-button-visual query-visual" aria-hidden="true"
        ><slot name="query-icon" @slotchange=${this.#onQuerySlotChange}>${this.queryIcon ?? ''}</slot></span
      >
    </button>`;
  }

  protected override renderAfterBox(): unknown {
    return html`<div
      part="popup"
      class="popup ${this.open ? 'open' : ''}"
      popover="manual"
      @mousedown=${this.keepFocus}
      @click=${this.#onListClick}
    >
      <div
        part="listbox"
        class="list"
        id="listbox"
        role="listbox"
        tabindex="-1"
        aria-label=${this.header || this.accessibleLabel() || 'Suggestions'}
      >
        <slot></slot>
        ${this.itemsSource?.map(
          (data) => html`<win-auto-suggest-box-item .data=${data}>${this.#textOf(data)}</win-auto-suggest-box-item>`,
        )}
      </div>
    </div>`;
  }

  #textOf(data: unknown): string {
    let value = data;
    if (this.textMemberPath && typeof data === 'object')
      for (const key of this.textMemberPath.split('.')) value = (value as Record<string, unknown> | null | undefined)?.[key];
    return value == null ? '' : String(value);
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has('itemsSource')) {
      // Lit gives the old rows new texts, so a row would stay selected with another suggestion.
      this.#select(null);
      this.#itemsChanged();
    }
    if (this.open && (this.isDisabled || this.readOnly || !this.#hasItems)) this.open = false;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (this.open) this.#show();
    else this.#hide();
  }

  formResetCallback(): void {
    this.value = this.defaultValue;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  protected override onTextInput(): void {
    this.#edited = true;
    this.#select(null);
    this.#expecting = true;
    this.#queueTextChanged('user-input');
    this.open = this.#hasItems;
  }

  /** `change`, when the user made the text another one than at the last `change`. */
  protected override commitText(): void {
    const edited = this.#edited;
    this.#edited = false;
    if (!edited || this.value === this.#committed) return;
    this.#committed = this.value;
    super.commitText();
  }

  /** Put a suggestion, or what the user typed, in the box. */
  #setText(value: string, reason: AutoSuggestBoxTextChangeReason): void {
    if (value === this.value) return;
    this.#edited = true;
    this.value = value;
    const input = this.input;
    if (input) {
      input.value = value;
      input.setSelectionRange(value.length, value.length);
    }
    this.#queueTextChanged(reason);
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  }

  #queueTextChanged(reason: AutoSuggestBoxTextChangeReason): void {
    this.#reason = reason;
    clearTimeout(this.#timer);
    this.#timer = window.setTimeout(() => {
      const detail: AutoSuggestBoxTextChangedDetail = { reason: this.#reason, text: this.value };
      this.dispatchEvent(new CustomEvent('textchanged', { detail }));
    }, TEXT_CHANGED_MS);
  }

  #submit(item: WinAutoSuggestBoxItem | null): void {
    this.#expecting = false;
    this.commitText();
    const detail: AutoSuggestBoxQuerySubmittedDetail = {
      queryText: this.value,
      chosenSuggestion: item ? item.data : null,
      item,
    };
    this.dispatchEvent(new CustomEvent('querysubmitted', { detail }));
    this.open = false;
  }

  // --- The suggestions --------------------------------------------------------

  #select(item: WinAutoSuggestBoxItem | null): void {
    if (this.#selected) this.#selected.selected = false;
    this.#selected = item;
    if (item) item.selected = true;
    // The options are in another tree than the input when they are children, where an id
    // does not reach. Browsers without this property still read the text that changes.
    const input = this.input;
    if (input && 'ariaActiveDescendantElement' in input) input.ariaActiveDescendantElement = item;
  }

  /** Select a suggestion as the user's choice, or none, which brings back what was typed. */
  #choose(item: WinAutoSuggestBoxItem | null): void {
    if (item === this.#selected) return;
    if (!this.#selected) this.#typed = this.value;
    this.#select(item);
    this.#reveal(item ?? this.items[0]);
    if (!item) {
      this.#setText(this.#typed, 'programmatic');
      return;
    }
    if (this.updateTextOnSelect) this.#setText(item.value, 'suggestion-chosen');
    const detail: AutoSuggestBoxSuggestionChosenDetail = { suggestion: item.data, item };
    this.dispatchEvent(new CustomEvent('suggestionchosen', { detail }));
  }

  #reveal(item: WinAutoSuggestBoxItem | undefined): void {
    const list = this.#list;
    if (!item || !list) return;
    const l = list.getBoundingClientRect();
    const r = item.getBoundingClientRect();
    if (r.top < l.top) list.scrollTop -= l.top - r.top;
    else if (r.bottom > l.bottom) list.scrollTop += r.bottom - l.bottom;
  }

  #onChildrenChange = (records: MutationRecord[]): void => {
    // Not what happens in a header or an icon.
    if (!records.some((r) => r.target === this || r.target instanceof WinAutoSuggestBoxItem)) return;
    if (this.#selected && !this.items.includes(this.#selected)) this.#select(null);
    this.#itemsChanged();
    // A list that stays open may need another place.
    if (this.open) this.#position();
  };

  #itemsChanged(): void {
    if (this.#expecting && this.matches(':focus-within')) this.open = this.#hasItems;
    else if (!this.#hasItems) this.open = false;
  }

  // --- Opening and closing ----------------------------------------------------

  get #popup(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.popup') ?? null;
  }

  get #list(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.list') ?? null;
  }

  #show(): void {
    const popup = this.#popup;
    if (!popup) return;
    if (this.#shown) {
      this.#position();
      return;
    }
    this.#shown = true;
    if (supportsPopover && !popup.matches(':popover-open')) popup.showPopover();
    this.#position();
    document.addEventListener('pointerdown', this.#onOutsidePointerDown, true);
    document.addEventListener('scroll', this.#onViewportChange, true);
    window.addEventListener('resize', this.#onViewportChange);
    window.visualViewport?.addEventListener('resize', this.#onViewportChange);
    window.visualViewport?.addEventListener('scroll', this.#onViewportChange);
    if (!this.matches(':focus-within')) this.focus({ preventScroll: true });
    this.dispatchEvent(new Event('open'));
  }

  #hide(): void {
    if (!this.#shown) return;
    this.#shown = false;
    document.removeEventListener('pointerdown', this.#onOutsidePointerDown, true);
    document.removeEventListener('scroll', this.#onViewportChange, true);
    window.removeEventListener('resize', this.#onViewportChange);
    window.visualViewport?.removeEventListener('resize', this.#onViewportChange);
    window.visualViewport?.removeEventListener('scroll', this.#onViewportChange);
    this.setState('list-below', false);
    this.setState('list-above', false);
    this.#select(null);
    const popup = this.#popup;
    if (popup && supportsPopover && popup.matches(':popover-open')) popup.hidePopover();
    this.dispatchEvent(new Event('close'));
  }

  /**
   * On the side of the box that has more room, over its edge by 1. `visualViewport` is what
   * an on-screen keyboard leaves of the page.
   */
  #position(): void {
    const popup = this.#popup;
    const base = this.renderRoot.querySelector('.base');
    if (!popup || !base) return;
    const box = base.getBoundingClientRect();
    const height = document.documentElement.clientHeight;
    const view = window.visualViewport;
    const top = view?.offsetTop ?? 0;
    const bottom = Math.min(height, top + (view?.height ?? height));
    const above = box.top - top >= bottom - box.bottom;
    const list = this.#list!;
    popup.classList.toggle('above', above);
    popup.style.left = `${box.left}px`;
    popup.style.width = `${box.width}px`;
    popup.style.top = above ? 'auto' : `${box.bottom - 1}px`;
    popup.style.bottom = above ? `${height - box.top - 1}px` : 'auto';
    // Its border and padding take 6.
    list.style.maxHeight = `min(374px, ${Math.max(0, (above ? box.top - top : bottom - box.bottom) - 6)}px)`;
    this.setState('list-above', above);
    this.setState('list-below', !above);
  }

  // --- Events -----------------------------------------------------------------

  protected override onInputKeyDown(e: KeyboardEvent): void {
    // Keys that belong to an input method's own list of candidates.
    if (e.isComposing || this.isDisabled) return;
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (!this.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        this.#step((e.key === 'ArrowDown') !== this.customStates?.has('list-above') ? 1 : -1);
        break;
      case 'Enter':
        this.#submit(this.#selected);
        break;
      case 'Escape':
      case 'Tab':
        if (!this.open) return;
        this.#choose(null);
        this.#expecting = false;
        this.open = false;
        // Tab still moves on.
        if (e.key === 'Tab') return;
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  /** One suggestion further from the box, or closer to it. Past either end is the box itself. */
  #step(delta: 1 | -1): void {
    const items = this.items;
    const at = this.#selected ? items.indexOf(this.#selected) : -1;
    const next = at < 0 && delta < 0 ? items.length - 1 : at + delta;
    if (items.length === 1 && at === 0) return;
    this.#choose(items[next] ?? null);
  }

  #onListClick = (e: MouseEvent): void => {
    const item = e.composedPath().find((n): n is WinAutoSuggestBoxItem => n instanceof WinAutoSuggestBoxItem);
    if (!item) return;
    this.#choose(item);
    this.#submit(item);
  };

  #onQueryClick = (): void => {
    // Always the text itself, also with the arrow keys on a suggestion.
    this.#select(null);
    this.#submit(null);
  };

  #onFocusIn = (): void => {
    this.#committed = this.value;
    this.#edited = false;
    this.#expecting = true;
    // Coming back to the window is not coming back to the box.
    if (this.value && !this.#windowLeft) this.open = this.#hasItems;
    this.#windowLeft = false;
  };

  #onFocusOut = (e: FocusEvent): void => {
    if (e.relatedTarget instanceof Node && this.renderRoot.contains(e.relatedTarget)) return;
    this.#windowLeft = !document.hasFocus();
    this.#expecting = false;
    this.open = false;
    this.commitText();
  };

  #onOutsidePointerDown = (e: PointerEvent): void => {
    if (!e.composedPath().includes(this)) this.open = false;
  };

  #onViewportChange = (e: Event): void => {
    if (e.composedPath().includes(this.#list!)) return;
    const box = this.renderRoot.querySelector('.base')!.getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= document.documentElement.clientHeight) this.open = false;
    else this.#position();
  };

  #onQuerySlotChange(e: Event): void {
    this._hasQuerySlot = (e.target as HTMLSlotElement).assignedNodes().length > 0;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-auto-suggest-box': WinAutoSuggestBox;
  }
}
