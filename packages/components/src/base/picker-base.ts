import { html, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { movedSince } from './moved.js';
import { WinFormElement } from './win-element.js';

/** The name of a field in the page's language, lower case as WinUI shows it ("month"). */
export function fieldName(locale: string, field: 'year' | 'month' | 'day' | 'hour' | 'minute', fallback: string): string {
  try {
    const names = new Intl.DisplayNames(locale, { type: 'dateTimeField' } as unknown as Intl.DisplayNamesOptions);
    return names.of(field)?.toLocaleLowerCase(locale) ?? fallback;
  } catch {
    return fallback;
  }
}

/** One column of a picker's flyout: WinUI's LoopingSelector. */
export interface PickerColumn {
  /** `day`, `month`, `year`, `hour`, `minute` or `period`. */
  key: string;
  /** Accessible name of the column. */
  label: string;
  /** The texts of the rows. */
  items: string[];
  /** The selected row. */
  index: number;
  /** After the last row comes the first again. */
  loop: boolean;
  /** Share of the width (WinUI's star sizes: 78, 132, 78). */
  weight: number;
  /** Text from the start edge with 9px before it (the month), else centred. */
  start?: boolean;
}

/** One field of the closed button. */
export interface PickerCell {
  key: string;
  text: string;
  weight: number;
  start?: boolean;
}

/** LoopingSelector ItemHeight (DatePickerFlyoutPresenterItemHeight, TimePickerFlyoutPresenterItemHeight). */
export const ROW_HEIGHT = 40;
/** The presenter's MaxHeight. */
const FLYOUT_HEIGHT = 398;
/** AcceptDismissHostGrid Height. */
const BUTTONS_HEIGHT = 41;
/** Rows drawn above and below the middle one: enough for 398 DIP. */
const SPARE_ROWS = 5;
/** How long a column takes to reach the row it is going to (ScrollViewer's ChangeView). */
const SCROLL_MS = 250;
/** RepeatButton Delay and Interval. */
const REPEAT_DELAY_MS = 250;
const REPEAT_INTERVAL_MS = 250;

/** Segoe Fluent Icons: Accept, Cancel, CaretUpSolid8, CaretDownSolid8. */
const ACCEPT_GLYPH = '';
const DISMISS_GLYPH = '';
const UP_GLYPH = '';
const DOWN_GLYPH = '';

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;
const mod = (n: number, m: number): number => ((n % m) + m) % m;

interface ColumnMotion {
  /** Where the column is, in rows; fractional while it moves. Not wrapped for a looping column. */
  pos: number;
  /** Where it is going. */
  target: number;
  from: number;
  start: number;
  frame: number;
}

/**
 * What DatePicker and TimePicker share: a button that shows the value in fields, and a flyout of
 * columns that loop, with Accept and Dismiss.
 *
 * The flyout is in the shadow root, as ComboBox's list is. It opens with its highlighted row over the
 * button (DateTimePickerFlyoutHelper::CalculatePlacementPosition) and as wide as the button. Changes in
 * it count only once accepted.
 */
export abstract class WinPickerBase extends WinFormElement {
  static override shadowRootOptions: ShadowRootInit = { ...WinFormElement.shadowRootOptions, delegatesFocus: true };

  static override properties: PropertyDeclarations = {
    open: { type: Boolean, reflect: true },
    header: { type: String, reflect: true },
    label: { type: String, reflect: true },
    required: { type: Boolean, reflect: true },
    _hasHeaderSlot: { state: true, attribute: false },
  };

  /** Whether the flyout is showing. Setting it opens or closes the flyout without accepting. */
  declare open: boolean;
  /** Text above the button (WinUI Header); it labels the picker. */
  declare header: string | undefined;
  /** Accessible name when there is no visible header. */
  declare label: string | undefined;
  /** A value is needed to submit the form. */
  declare required: boolean;
  declare private _hasHeaderSlot: boolean;

  /** The flyout's listeners are attached. */
  #shown = false;
  /** Whether it has moved since its popup was placed. */
  #moved: () => boolean = () => true;
  #motion = new Map<string, ColumnMotion>();
  #repeat = 0;
  #wheel = 0;
  #drag: { key: string; id: number; y: number; pos: number; lastY: number; lastT: number; v: number } | null = null;

  constructor() {
    super();
    this.open = false;
    this.required = false;
    this._hasHeaderSlot = false;
    this.addEventListener('keydown', this.#onHostKeyDown);
    this.addEventListener('focusout', this.#onFocusOut);
  }

  // --- What a picker says --------------------------------------------------------

  /** The columns of the flyout, in the order they show, from what is being picked. */
  protected abstract pickerColumns(): PickerColumn[];
  /** The fields of the closed button, in the order they show. */
  protected abstract buttonCells(): PickerCell[];
  /** Whether there is a value (WinUI HasDate / HasTime). */
  protected abstract get hasValue(): boolean;
  /** Start picking from the value, or from now when there is none. */
  protected abstract beginPicking(): void;
  /** A column has come to rest on a row. */
  protected abstract pick(key: string, index: number): void;
  /** Take what was picked as the value. Returns whether the value changed. */
  protected abstract acceptPicked(): boolean;
  /** The flyout's accessible name. */
  protected abstract get pickerName(): string;
  /** The value to submit, or null. */
  protected abstract get formValue(): string | null;
  /** The message when a value is required. */
  protected abstract get missingMessage(): string;

  // --- Rendering ------------------------------------------------------------------

  override render() {
    const showHeader = this._hasHeaderSlot || !!this.header;
    const disabled = this.isDisabled;
    const hostDescription = this.hostDescription();
    const cells = this.buttonCells();
    const label = showHeader ? undefined : this.label || this.hostLabel();
    // Named by what it shows, as the fields read: a name that says it otherwise ("May 21, 1990")
    // would not match the visible text that voice control users speak.
    const shown = cells.map((c) => c.text).join(' ');
    return html`<div part="header" class="header" id="header" ?hidden=${!showHeader}>
        <slot name="header" @slotchange=${this.#onHeaderSlotChange}>${this.header ?? ''}</slot>
      </div>
      <div class="field">
        <div
          part="base"
          class="base ${this.hasValue ? '' : 'empty'}"
          role="button"
          tabindex=${disabled ? nothing : '0'}
          aria-haspopup="dialog"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-labelledby=${showHeader ? 'header value' : nothing}
          aria-label=${ifDefined(showHeader ? undefined : [label || this.pickerName, shown].join(', '))}
          aria-describedby=${hostDescription ? 'host-description' : nothing}
          aria-disabled=${disabled ? 'true' : nothing}
          aria-required=${this.required ? 'true' : nothing}
          @pointerdown=${this.#onBasePointerDown}
          @click=${this.#onBaseClick}
        >
          ${cells.map(
            (c, i) =>
              // The spacer's space keeps the fields apart in the page's text, as in the name.
              html`${i > 0 ? html`<span class="spacer" aria-hidden="true"> </span>` : nothing}<span
                  part="field"
                  class="cell ${c.start ? 'start' : ''}"
                  style="flex: ${c.weight} ${c.weight} 0"
                  aria-hidden="true"
                  >${c.text}</span
                >`,
          )}
          <span class="focus-ring"></span>
        </div>
      </div>
      <span id="value" hidden>${shown}</span>
      ${hostDescription ? html`<span id="host-description" hidden>${hostDescription}</span>` : nothing}
      ${this.#renderFlyout()}`;
  }

  #renderFlyout(): TemplateResult {
    const columns = this.open ? this.pickerColumns() : [];
    return html`<div
      part="flyout"
      class="popup ${this.open ? 'open' : ''}"
      role="dialog"
      aria-label=${this.pickerName}
      popover="manual"
      @keydown=${this.#onFlyoutKeyDown}
    >
      <div class="columns">
        <div class="band" part="highlight"></div>
        ${columns.map((c, i) => html`${i > 0 ? html`<span class="divider" aria-hidden="true"></span>` : nothing}${this.#renderColumn(c)}`)}
      </div>
      <div class="actions">
        <button part="accept" class="action" type="button" aria-label="Accept" @click=${this.#onAccept}>
          <span aria-hidden="true">${ACCEPT_GLYPH}</span><span class="focus-ring"></span>
        </button>
        <button part="dismiss" class="action" type="button" aria-label="Dismiss" @click=${this.#onDismiss}>
          <span aria-hidden="true">${DISMISS_GLYPH}</span><span class="focus-ring"></span>
        </button>
      </div>
    </div>`;
  }

  #renderColumn(c: PickerColumn): TemplateResult {
    const n = c.items.length;
    const motion = this.#motionOf(c);
    const pos = motion.pos;
    const middle = Math.round(pos);
    const rows: number[] = [];
    for (let k = middle - SPARE_ROWS; k <= middle + SPARE_ROWS; k++) if (c.loop || (k >= 0 && k < n)) rows.push(k);
    const row = (k: number) =>
      html`<div
        class="row ${k === middle ? 'current' : ''}"
        data-index=${mod(k, n)}
        style="transform: translateY(${(k - pos) * ROW_HEIGHT}px)"
      >
        <span class="content">${c.items[mod(k, n)]}</span>
      </div>`;
    const selected = mod(motion.target, n);
    return html`<div
      class="column ${c.start ? 'start' : ''}"
      style="flex: ${c.weight} ${c.weight} 0"
      role="spinbutton"
      tabindex="0"
      data-key=${c.key}
      aria-label=${c.label}
      aria-valuenow=${selected}
      aria-valuemin="0"
      aria-valuemax=${n - 1}
      aria-valuetext=${c.items[selected] ?? ''}
      @keydown=${this.#onColumnKeyDown}
      @wheel=${this.#onWheel}
      @pointerdown=${this.#onColumnPointerDown}
      @pointermove=${this.#onColumnPointerMove}
      @pointerup=${this.#onColumnPointerUp}
      @pointercancel=${this.#onColumnPointerUp}
      @click=${this.#onRowClick}
    >
      <div class="rows" aria-hidden="true">${rows.map(row)}</div>
      <div class="rows on-accent" aria-hidden="true">${rows.map(row)}</div>
      ${c.loop || selected > 0
        ? html`<span class="step up" aria-hidden="true" data-step="-1" @pointerdown=${this.#onStepDown}>${UP_GLYPH}</span>`
        : nothing}
      ${c.loop || selected < n - 1
        ? html`<span class="step down" aria-hidden="true" data-step="1" @pointerdown=${this.#onStepDown}>${DOWN_GLYPH}</span>`
        : nothing}
      <span class="focus-ring"></span>
    </div>`;
  }

  // --- Lifecycle ------------------------------------------------------------------

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (this.open && (this.isDisabled || !this.isConnected)) this.open = false;
    if (changed.has('open') && this.open && !this.#shown) {
      this.#stopAll();
      this.beginPicking();
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.syncForm();
    if (changed.has('open') && (changed.get('open') !== undefined || this.open)) {
      if (this.open) this.#show();
      else this.#hide();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.open) {
      this.open = false;
      this.#hide();
    }
  }

  /** Set the form value and validity from the value. */
  protected syncForm(): void {
    const value = this.formValue;
    this.internals.setFormValue(value);
    const anchor = this.#base ?? undefined;
    if (this.required && value === null) this.internals.setValidity({ valueMissing: true }, this.missingMessage, anchor);
    else this.internals.setValidity({});
  }

  /** The locale of the page around the picker. */
  protected get locale(): string {
    const lang = (this.closest('[lang]') as HTMLElement | null)?.lang;
    return lang || (typeof navigator !== 'undefined' ? navigator.language : 'en-US') || 'en-US';
  }

  // --- The flyout -------------------------------------------------------------------

  get #base(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.base') ?? null;
  }

  get #popup(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.popup') ?? null;
  }

  #columnElements(): HTMLElement[] {
    return [...(this.renderRoot?.querySelectorAll<HTMLElement>('.column') ?? [])];
  }

  #show(): void {
    const popup = this.#popup;
    if (!popup || this.#shown) return;
    this.#shown = true;
    if (supportsPopover && !popup.matches(':popover-open')) popup.showPopover();
    this.#position();
    this.#moved = movedSince(this.#base);
    document.addEventListener('pointerdown', this.#onOutsidePointerDown, true);
    document.addEventListener('scroll', this.#onScroll, true);
    window.addEventListener('resize', this.#onViewportChange);
    window.addEventListener('blur', this.#onViewportChange);
    this.#columnElements()[0]?.focus({ preventScroll: true });
    this.dispatchEvent(new Event('open'));
  }

  #hide(): void {
    if (!this.#shown) return;
    this.#shown = false;
    this.#stopAll();
    document.removeEventListener('pointerdown', this.#onOutsidePointerDown, true);
    document.removeEventListener('scroll', this.#onScroll, true);
    window.removeEventListener('resize', this.#onViewportChange);
    window.removeEventListener('blur', this.#onViewportChange);
    const popup = this.#popup;
    const inside = popup?.contains(this.shadowRoot?.activeElement ?? null);
    if (popup && supportsPopover && popup.matches(':popover-open')) popup.hidePopover();
    if (inside) this.#base?.focus({ preventScroll: true });
    this.dispatchEvent(new Event('close'));
  }

  /** Close without accepting, handing focus back to the button. */
  #dismiss(): void {
    if (!this.open) return;
    this.#base?.focus({ preventScroll: true });
    this.open = false;
  }

  #accept(): void {
    if (!this.open) return;
    this.#settleAll();
    const changed = this.acceptPicked();
    this.#base?.focus({ preventScroll: true });
    this.open = false;
    this.requestUpdate();
    if (changed) {
      this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  /**
   * As wide as the button, with the highlighted row centred on it, then kept on screen. The presenter
   * is 398 high, less when the window is not.
   */
  #position(): void {
    const popup = this.#popup;
    const base = this.#base;
    if (!popup || !base) return;
    const box = base.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const height = Math.min(FLYOUT_HEIGHT, vh);
    popup.style.width = `${box.width}px`;
    popup.style.height = `${height}px`;
    const band = (height - 2 - BUTTONS_HEIGHT) / 2;
    let top = box.top + box.height / 2 - 1 - band;
    top = Math.max(0, Math.min(top, vh - height));
    const left = Math.max(0, Math.min(box.left, vw - box.width));
    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
    popup.style.setProperty('--_split-top', `${1 + band - ROW_HEIGHT / 2}px`);
    popup.style.setProperty('--_split-bottom', `${height - 1 - band - ROW_HEIGHT / 2}px`);
  }

  // --- Columns ----------------------------------------------------------------------

  #motionOf(c: PickerColumn): ColumnMotion {
    let m = this.#motion.get(c.key);
    const n = c.items.length;
    if (!m) {
      m = { pos: c.index, target: c.index, from: c.index, start: 0, frame: 0 };
      this.#motion.set(c.key, m);
    } else if (!m.frame && !this.#drag) {
      // At rest: follow the picked row, which can change from outside (fewer days in a month).
      if (mod(m.target, n) !== c.index || (!c.loop && m.target !== c.index)) {
        m.pos = m.target = m.from = c.index;
      }
    }
    return m;
  }

  #column(key: string): PickerColumn | undefined {
    return this.pickerColumns().find((c) => c.key === key);
  }

  /** Move a column by `delta` rows, or to `to`, with WinUI's scroll animation. */
  #move(key: string, delta: number, to?: number): void {
    const c = this.#column(key);
    const m = c && this.#motion.get(key);
    if (!c || !m) return;
    const n = c.items.length;
    let target = to !== undefined ? to : m.target + delta;
    if (!c.loop) target = Math.max(0, Math.min(n - 1, target));
    if (target === m.target && !m.frame) return;
    m.target = target;
    m.from = m.pos;
    m.start = performance.now();
    if (!m.frame) m.frame = requestAnimationFrame(() => this.#step(key));
  }

  #step = (key: string): void => {
    const m = this.#motion.get(key);
    if (!m) return;
    const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = reduced ? 1 : Math.min(1, (performance.now() - m.start) / SCROLL_MS);
    const eased = 1 - Math.pow(1 - t, 3);
    m.pos = m.from + (m.target - m.from) * eased;
    if (t >= 1) {
      m.pos = m.target;
      m.frame = 0;
      this.#settle(key);
    } else {
      m.frame = requestAnimationFrame(() => this.#step(key));
    }
    this.requestUpdate();
  };

  /** A column has stopped: tell the picker which row it is on. */
  #settle(key: string): void {
    const c = this.#column(key);
    const m = this.#motion.get(key);
    if (!c || !m) return;
    const index = mod(Math.round(m.target), c.items.length);
    m.pos = m.target = m.from = c.loop ? Math.round(m.target) : index;
    this.pick(key, index);
    this.requestUpdate();
  }

  /** Finish every motion at once, as Accept does. */
  #settleAll(): void {
    for (const [key, m] of this.#motion) {
      if (m.frame) {
        cancelAnimationFrame(m.frame);
        m.frame = 0;
        m.pos = m.target;
        this.#settle(key);
      }
    }
  }

  #stopAll(): void {
    for (const m of this.#motion.values()) if (m.frame) cancelAnimationFrame(m.frame);
    this.#motion.clear();
    this.#stopRepeat();
    this.#drag = null;
  }

  #keyOf(e: Event): string | null {
    return (e.currentTarget as HTMLElement).dataset.key ?? null;
  }

  // --- Events -----------------------------------------------------------------------

  #onBasePointerDown = (e: PointerEvent): void => {
    if (this.isDisabled || e.button !== 0) return;
    this.setState('pressed', true);
    const release = (): void => {
      this.setState('pressed', false);
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
  };

  #onBaseClick = (): void => {
    if (this.isDisabled) return;
    if (this.open) this.#dismiss();
    else this.open = true;
  };

  /** Alt+Down or Alt+Up opens the flyout (DatePicker::OnKeyDown). Space and Enter click the button. */
  #onHostKeyDown = (e: KeyboardEvent): void => {
    if (this.isDisabled || this.open) return;
    const onBase = e.composedPath()[0] === this.#base;
    if (!onBase) return;
    if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      this.open = true;
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (e.key === 'Enter') this.open = true;
    }
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keyup', this.#onHostKeyUp);
  }

  #onHostKeyUp = (e: KeyboardEvent): void => {
    if (e.key === ' ' && !this.open && !this.isDisabled && e.composedPath()[0] === this.#base) this.open = true;
  };

  #onFlyoutKeyDown = (e: KeyboardEvent): void => {
    if ((e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) || ((e.key === 'Enter' || e.key === ' ') && this.#inColumn(e))) {
      e.preventDefault();
      this.#accept();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.#dismiss();
    } else if (e.key === 'Tab') {
      // FlyoutPresenter's TabNavigation is Cycle.
      const stops = [...this.#columnElements(), ...(this.renderRoot.querySelectorAll<HTMLElement>('.action') ?? [])];
      const at = stops.indexOf(this.shadowRoot?.activeElement as HTMLElement);
      const next = stops[mod(at + (e.shiftKey ? -1 : 1), stops.length)];
      if (next) {
        e.preventDefault();
        next.focus({ preventScroll: true });
      }
    }
  };

  #inColumn(e: Event): boolean {
    return (e.composedPath()[0] as HTMLElement).classList?.contains('column') ?? false;
  }

  #onColumnKeyDown = (e: KeyboardEvent): void => {
    const key = this.#keyOf(e);
    if (!key || e.altKey || e.ctrlKey || e.metaKey) return;
    const c = this.#column(key);
    if (!c) return;
    const page = Math.round(this.#rowsInView() / 2);
    switch (e.key) {
      case 'ArrowUp':
        this.#move(key, -1);
        break;
      case 'ArrowDown':
        this.#move(key, 1);
        break;
      case 'PageUp':
        this.#move(key, -page);
        break;
      case 'PageDown':
        this.#move(key, page);
        break;
      case 'Home':
        this.#jump(key, 0);
        break;
      case 'End':
        this.#jump(key, c.items.length - 1);
        break;
      case 'ArrowLeft':
      case 'ArrowRight': {
        const columns = this.#columnElements();
        const at = columns.indexOf(e.currentTarget as HTMLElement);
        const rtl = getComputedStyle(this).direction === 'rtl';
        const forward = (e.key === 'ArrowRight') !== rtl;
        const next = columns[at + (forward ? 1 : -1)];
        next?.focus({ preventScroll: true });
        break;
      }
      default:
        return;
    }
    e.preventDefault();
  };

  /** Home and End go there at once (LoopingSelector::HandleHomeKeyPress). */
  #jump(key: string, index: number): void {
    const m = this.#motion.get(key);
    if (!m) return;
    if (m.frame) cancelAnimationFrame(m.frame);
    m.frame = 0;
    m.pos = m.target = m.from = index;
    this.#settle(key);
  }

  #rowsInView(): number {
    const popup = this.#popup;
    const height = popup ? popup.getBoundingClientRect().height : FLYOUT_HEIGHT;
    return (height - 2 - BUTTONS_HEIGHT) / ROW_HEIGHT;
  }

  /** A notch of the wheel moves one row; a touchpad moves one row for every row height it scrolls. */
  #onWheel = (e: WheelEvent): void => {
    const key = this.#keyOf(e);
    if (!key || e.deltaY === 0) return;
    e.preventDefault();
    if (e.deltaMode !== 0 || Math.abs(e.deltaY) >= 50) {
      this.#wheel = 0;
      this.#move(key, Math.sign(e.deltaY));
      return;
    }
    this.#wheel += e.deltaY;
    while (Math.abs(this.#wheel) >= ROW_HEIGHT) {
      const s = Math.sign(this.#wheel);
      this.#wheel -= s * ROW_HEIGHT;
      this.#move(key, s);
    }
  };

  /** A tap on a row brings it to the middle (LoopingSelector::OnItemTapped). */
  #onRowClick = (e: MouseEvent): void => {
    const key = this.#keyOf(e);
    if (!key || this.#dragged) return;
    const row = e.composedPath().find((n): n is HTMLElement => n instanceof HTMLElement && n.classList.contains('row'));
    const m = this.#motion.get(key);
    if (!row || !m) return;
    const transform = row.style.transform.match(/-?[\d.]+/);
    const offset = Math.round(Number(transform?.[0] ?? 0) / ROW_HEIGHT);
    this.#move(key, offset === 0 ? 0 : Math.round(m.pos) + offset - m.target);
  };

  #dragged = false;

  /** Touch and pen drag the rows, which then come to rest on the nearest. A mouse uses the wheel. */
  #onColumnPointerDown = (e: PointerEvent): void => {
    const key = this.#keyOf(e);
    this.#dragged = false;
    if (!key || e.pointerType === 'mouse') return;
    const m = this.#motion.get(key);
    if (!m) return;
    if (m.frame) cancelAnimationFrame(m.frame);
    m.frame = 0;
    this.#drag = { key, id: e.pointerId, y: e.clientY, pos: m.pos, lastY: e.clientY, lastT: e.timeStamp, v: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  #onColumnPointerMove = (e: PointerEvent): void => {
    const d = this.#drag;
    if (!d || d.id !== e.pointerId) return;
    const m = this.#motion.get(d.key);
    const c = this.#column(d.key);
    if (!m || !c) return;
    if (Math.abs(e.clientY - d.y) > 4) this.#dragged = true;
    let pos = d.pos - (e.clientY - d.y) / ROW_HEIGHT;
    if (!c.loop) pos = Math.max(-0.5, Math.min(c.items.length - 0.5, pos));
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.v = (d.lastY - e.clientY) / ROW_HEIGHT / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    m.pos = m.target = m.from = pos;
    this.requestUpdate();
  };

  #onColumnPointerUp = (e: PointerEvent): void => {
    const d = this.#drag;
    if (!d || d.id !== e.pointerId) return;
    this.#drag = null;
    const m = this.#motion.get(d.key);
    if (!m) return;
    // Carry on for a while at the speed of the last move, then rest on a row.
    const goal = Math.round(m.pos + d.v * 300);
    this.#move(d.key, 0, goal);
    if (goal === m.pos) this.#settle(d.key);
  };

  /** The up and down buttons of a column under the mouse (RepeatButton). */
  #onStepDown = (e: PointerEvent): void => {
    e.stopPropagation();
    if (e.button !== 0) return;
    e.preventDefault();
    const step = Number((e.currentTarget as HTMLElement).dataset.step);
    const column = (e.currentTarget as HTMLElement).closest<HTMLElement>('.column');
    const key = column?.dataset.key;
    if (!key) return;
    column.focus({ preventScroll: true });
    (e.currentTarget as HTMLElement).classList.add('pressed');
    const target = e.currentTarget as HTMLElement;
    this.#move(key, step);
    this.#stopRepeat();
    const repeat = (): void => {
      this.#move(key, step);
      this.#repeat = window.setTimeout(repeat, REPEAT_INTERVAL_MS);
    };
    this.#repeat = window.setTimeout(repeat, REPEAT_DELAY_MS);
    const up = (): void => {
      target.classList.remove('pressed');
      this.#stopRepeat();
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
    };
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
  };

  #stopRepeat(): void {
    if (this.#repeat) clearTimeout(this.#repeat);
    this.#repeat = 0;
  }

  #onAccept = (): void => {
    this.#accept();
  };

  #onDismiss = (): void => {
    this.#dismiss();
  };

  #onOutsidePointerDown = (e: PointerEvent): void => {
    if (!e.composedPath().includes(this)) this.open = false;
  };

  // Scrolling the page would leave the flyout behind: close it, as WinUI does when its window moves.
  #onScroll = (e: Event): void => {
    if (!e.composedPath().includes(this) && this.#moved()) this.open = false;
  };

  #onViewportChange = (): void => {
    this.open = false;
  };

  #onFocusOut = (e: FocusEvent): void => {
    if (!this.open) return;
    const next = e.relatedTarget as Node | null;
    if (next && (this.contains(next) || this.shadowRoot?.contains(next))) return;
    // Focus moved inside the shadow root has no relatedTarget outside it: wait and look.
    queueMicrotask(() => {
      const active = this.shadowRoot?.activeElement;
      if (!active && this.open) this.open = false;
    });
  };

  #onHeaderSlotChange(e: Event): void {
    this._hasHeaderSlot = (e.target as HTMLSlotElement).assignedNodes().length > 0;
  }
}
