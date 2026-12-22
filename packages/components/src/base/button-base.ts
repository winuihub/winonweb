import { WinFormElement } from './win-element.js';

/**
 * WinUI's ButtonBase: a host that activates with a click, Space or Enter.
 *
 * KeyDown of Space or Enter only shows the pressed state; KeyUp is the click, as in
 * ButtonBase.OnKeyUp. The click is the host's own `click()`, so every activation path
 * runs through one `click` event.
 *
 * Subclasses override `activate(e)` for their action. A state change (a toggle) runs
 * synchronously, as a native checkbox flips before its listeners see the click. A
 * default action (submit, navigate) goes through `afterClick`, so any listener, on the
 * element or an ancestor, can cancel it with `preventDefault()`, as on `<button>` and `<a>`.
 */
export class WinButtonBase extends WinFormElement {
  #keyPressed: 'Space' | 'Enter' | null = null;

  constructor() {
    super();
    this.addEventListener('click', (e) => {
      if (this.isDisabled || e.defaultPrevented) return;
      this.activate(e);
    });
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('keyup', this.#onKeyUp);
    this.addEventListener('blur', this.#clearKeyPress);
  }

  /** The control's action for a click that was not cancelled before this element saw it. */
  protected activate(_e: MouseEvent): void {}

  /**
   * Run a default action once the click has finished propagating, unless a listener
   * cancelled it. A dispatch can interleave microtasks (one per listener for a user
   * click), so only a task is reliably after the whole dispatch.
   */
  protected afterClick(e: MouseEvent, action: () => void): void {
    setTimeout(() => {
      if (!e.defaultPrevented && !this.isDisabled) action();
    });
  }

  // Keys on the host only: a focusable child (a menu nested in a drop-down button)
  // handles its own, and its Space must not press the button that contains it.
  #onKeyDown = (e: KeyboardEvent): void => {
    if (e.target !== this || this.isDisabled || e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key === ' ' ? 'Space' : e.key === 'Enter' ? 'Enter' : null;
    if (!key) return;
    e.preventDefault();
    if (e.repeat) return;
    this.#keyPressed = key;
    this.setState('pressed', true);
  };

  #onKeyUp = (e: KeyboardEvent): void => {
    const key = e.key === ' ' ? 'Space' : e.key === 'Enter' ? 'Enter' : null;
    if (e.target !== this || !key || key !== this.#keyPressed) return;
    e.preventDefault();
    this.#clearKeyPress();
    if (!this.isDisabled) this.click();
  };

  #clearKeyPress = (): void => {
    this.#keyPressed = null;
    this.setState('pressed', false);
  };
}
