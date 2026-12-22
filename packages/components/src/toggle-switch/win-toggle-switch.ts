import { html, type PropertyValues } from 'lit';
import { WinElement, WinFormElement } from '../base/win-element.js';
import { toggleSwitchStyles } from './toggle-switch.styles.js';

/** Pointer travel (px) before a press becomes a knob drag. */
const DRAG_THRESHOLD = 3;
/** Knob travel between Off and On: the KnobTranslateTransform X of the On state. */
const KNOB_TRAVEL = 20;

/**
 * A WinUI ToggleSwitch.
 *
 * @summary Turns an option on or off immediately, like a physical switch.
 *
 * @slot header - Header above the switch (WinUI's Header). Overrides the `header` attribute.
 * @slot on - Content shown to the right of the switch while on. Overrides `on-content`.
 * @slot off - Content shown to the right of the switch while off. Overrides `off-content`.
 *
 * @csspart base - Root: header and switch row.
 * @csspart header - The header.
 * @csspart track - The 40x20 track.
 * @csspart thumb - The knob.
 * @csspart content - The on/off content.
 *
 * @cssstate pressed - The switch is held down with Space.
 * @cssstate dragging - The knob is being dragged.
 *
 * @fires input - The user changed the state.
 * @fires change - The user changed the state.
 */
export class WinToggleSwitch extends WinFormElement {
  static override styles = [WinElement.styles, toggleSwitchStyles];

  static override properties = {
    checked: { type: Boolean, reflect: true },
    header: { type: String },
    onContent: { type: String, attribute: 'on-content' },
    offContent: { type: String, attribute: 'off-content' },
    value: { type: String },
    _headerSlotted: { state: true, attribute: false },
  };

  /** On (WinUI IsOn). */
  declare checked: boolean;
  /** Header text. Also the accessible name unless the host has its own `aria-label`. */
  declare header: string;
  /** Text shown while on. WinUI's default OnContent is "On". */
  declare onContent: string;
  /** Text shown while off. WinUI's default OffContent is "Off". */
  declare offContent: string;
  /** Submitted as `name=value` while on. Defaults to `on`. */
  declare value: string;
  declare private _headerSlotted: boolean;

  defaultChecked = false;
  #defaultsCaptured = false;
  #spacePressed = false;
  #drag: { pointerId: number; startX: number; from: number; dragging: boolean; offset: number } | null = null;
  #suppressClick = false;

  constructor() {
    super();
    this.checked = false;
    this.header = '';
    this.onContent = 'On';
    this.offContent = 'Off';
    this.value = 'on';
    this._headerSlotted = false;
    this.internals.role = 'switch';
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('keyup', this.#onKeyUp);
    this.addEventListener('blur', this.#clearKeyPress);
    this.addEventListener('pointerdown', this.#onPointerDown);
    this.addEventListener('pointermove', this.#onPointerMove);
    this.addEventListener('pointerup', this.#onPointerUp);
    this.addEventListener('pointercancel', this.#onPointerCancel);
  }

  override connectedCallback(): void {
    if (!this.#defaultsCaptured) {
      this.#defaultsCaptured = true;
      this.defaultChecked = this.hasAttribute('checked');
    }
    super.connectedCallback();
  }

  override render() {
    const hasHeader = this._headerSlotted || !!this.header;
    return html`<div part="base" class="base">
      <div part="header" class="header" ?hidden=${!hasHeader}>
        <slot name="header" @slotchange=${this.#onHeaderSlotChange}>${this.header}</slot>
      </div>
      <div class="area">
        <span class="focus-ring"></span>
        <span part="track" class="track"><span part="thumb" class="knob"></span></span>
        <span part="content" class="content" aria-hidden="true">
          <span class="on"><slot name="on">${this.onContent}</slot></span>
          <span class="off"><slot name="off">${this.offContent}</slot></span>
        </span>
      </div>
    </div>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('checked') || changed.has('value')) {
      this.internals.ariaChecked = this.checked ? 'true' : 'false';
      this.internals.setFormValue(this.checked ? this.value : null, this.checked ? 'on' : 'off');
    }
    if (changed.has('header') || changed.has('_headerSlotted')) this.#syncLabel();
  }

  formResetCallback(): void {
    this.checked = this.defaultChecked;
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state === 'on';
  }

  /** Flip the switch as a user would, firing input/change. */
  toggle(): void {
    this.#setChecked(!this.checked);
  }

  #setChecked(value: boolean): void {
    if (value === this.checked) return;
    this.checked = value;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** WinUI names the switch after its Header; the On/Off content is not part of the name. */
  #syncLabel(): void {
    let text = this.header;
    if (this._headerSlotted) {
      const slot = this.renderRoot.querySelector<HTMLSlotElement>('slot[name="header"]');
      text = (slot?.assignedNodes({ flatten: true }) ?? []).map((n) => n.textContent ?? '').join('').trim();
    }
    this.internals.ariaLabel = text || null;
  }

  #onHeaderSlotChange(e: Event): void {
    this._headerSlotted = (e.target as HTMLSlotElement).assignedNodes().length > 0;
    this.#syncLabel();
  }

  #onClick = (e: MouseEvent): void => {
    if (this.#suppressClick) {
      this.#suppressClick = false;
      return;
    }
    if (this.isDisabled || e.defaultPrevented) return;
    this.toggle();
  };

  #isRtl(): boolean {
    return this.matches(':dir(rtl)');
  }

  // Space shows the pressed state and toggles on release; Left/Right set Off/On
  // (mirrored in right-to-left), as WinUI's ToggleSwitch key handling does.
  #onKeyDown = (e: KeyboardEvent): void => {
    if (this.isDisabled || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ') {
      e.preventDefault();
      if (e.repeat) return;
      this.#spacePressed = true;
      this.setState('pressed', true);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      this.#setChecked((e.key === 'ArrowRight') !== this.#isRtl());
    }
  };

  #onKeyUp = (e: KeyboardEvent): void => {
    if (e.key !== ' ' || !this.#spacePressed) return;
    e.preventDefault();
    this.#clearKeyPress();
    if (!this.isDisabled) this.toggle();
  };

  #clearKeyPress = (): void => {
    this.#spacePressed = false;
    this.setState('pressed', false);
  };

  // --- Dragging the knob (WinUI's SwitchThumb covers the whole switch row) ------

  #onPointerDown = (e: PointerEvent): void => {
    if (this.isDisabled || e.button !== 0) return;
    const area = this.renderRoot.querySelector('.area');
    if (!area || !e.composedPath().includes(area)) return;
    this.#drag = { pointerId: e.pointerId, startX: e.clientX, from: this.checked ? KNOB_TRAVEL : 0, dragging: false, offset: 0 };
    try {
      this.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic events have no active pointer to capture.
    }
  };

  #onPointerMove = (e: PointerEvent): void => {
    const drag = this.#drag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    const dx = (e.clientX - drag.startX) * (this.#isRtl() ? -1 : 1);
    if (!drag.dragging && Math.abs(dx) < DRAG_THRESHOLD) return;
    drag.dragging = true;
    drag.offset = Math.min(KNOB_TRAVEL, Math.max(0, drag.from + dx));
    this.style.setProperty('--_drag-x', `${drag.offset}px`);
    this.setState('dragging', true);
  };

  #onPointerUp = (e: PointerEvent): void => {
    const drag = this.#drag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    this.#drag = null;
    if (!drag.dragging) return; // a plain press: the click that follows toggles
    this.#endDrag();
    this.#suppressClick = true;
    // A click may not follow if the pointer left the element; don't swallow a later one.
    setTimeout(() => (this.#suppressClick = false));
    this.#setChecked(drag.offset >= KNOB_TRAVEL / 2);
  };

  #onPointerCancel = (): void => {
    this.#drag = null;
    this.#endDrag();
  };

  #endDrag(): void {
    this.setState('dragging', false);
    this.style.removeProperty('--_drag-x');
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-toggle-switch': WinToggleSwitch;
  }
}
