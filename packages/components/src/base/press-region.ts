export interface PressRegionOptions {
  /** The focusable element with the button role. It may be the region itself or lie inside it. */
  surface: () => HTMLElement | null;
  /** Whether the region takes no input now. */
  disabled: () => boolean;
  /** The pressed look came or went. */
  pressed: (on: boolean) => void;
  /** The region was clicked, by pointer, key or assistive technology. */
  click: (e: MouseEvent) => void;
}

/**
 * ButtonBase's input for a region that holds other controls: a click anywhere on it
 * counts, except on a control inside it, which keeps its own clicks and keys.
 *
 * Bind the pointer and click handlers to the region, and the key and blur handlers to its
 * surface. Space and Enter press on key down and click on key up, as ButtonBase does.
 */
export class PressRegion {
  readonly #options: PressRegionOptions;
  #keyPressed: string | null = null;
  #pointerId: number | null = null;

  constructor(options: PressRegionOptions) {
    this.#options = options;
  }

  /** Forget a press in progress: the region went away, lost focus or was disabled. */
  end(): void {
    this.#keyPressed = null;
    this.#endPointer();
    this.#options.pressed(false);
  }

  /** Whether the event comes from a control inside the region, which keeps it for itself. */
  #fromControl(e: Event): boolean {
    const surface = this.#options.surface();
    for (const node of e.composedPath()) {
      if (node === e.currentTarget || node === surface) return false;
      if (!(node instanceof HTMLElement)) continue;
      if (node.tabIndex >= 0 || node.isContentEditable || node.matches('label, :disabled')) return true;
    }
    return false;
  }

  readonly onClick = (e: MouseEvent): void => {
    if (this.#options.disabled() || e.defaultPrevented || this.#fromControl(e)) return;
    // A click focuses a button. The browser does it when the surface is what was clicked.
    const surface = this.#options.surface();
    if (e.detail > 0 && surface && !e.composedPath().includes(surface)) surface.focus({ preventScroll: true });
    this.#options.click(e);
  };

  readonly onKeyDown = (e: KeyboardEvent): void => {
    if (e.target !== e.currentTarget || this.#options.disabled() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (e.repeat) return;
    this.#keyPressed = e.key;
    this.#options.pressed(true);
  };

  readonly onKeyUp = (e: KeyboardEvent): void => {
    if (e.target !== e.currentTarget || !this.#keyPressed || e.key !== this.#keyPressed) return;
    e.preventDefault();
    this.#keyPressed = null;
    this.#options.pressed(false);
    this.#options.surface()?.click();
  };

  readonly onBlur = (): void => this.end();

  readonly onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || this.#options.disabled() || this.#fromControl(e)) return;
    this.#pointerId = e.pointerId;
    window.addEventListener('pointerup', this.#onPointerEnd, true);
    window.addEventListener('pointercancel', this.#onPointerEnd, true);
    this.#options.pressed(true);
  };

  // Dragging off a held button releases its look, and back on presses it.
  readonly onPointerEnter = (e: PointerEvent): void => {
    if (e.pointerId === this.#pointerId) this.#options.pressed(true);
  };

  readonly onPointerLeave = (e: PointerEvent): void => {
    if (e.pointerId === this.#pointerId) this.#options.pressed(false);
  };

  #onPointerEnd = (e: PointerEvent): void => {
    if (e.pointerId !== this.#pointerId) return;
    this.#endPointer();
    this.#options.pressed(false);
  };

  #endPointer(): void {
    this.#pointerId = null;
    window.removeEventListener('pointerup', this.#onPointerEnd, true);
    window.removeEventListener('pointercancel', this.#onPointerEnd, true);
  }
}
