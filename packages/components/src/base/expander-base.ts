import type { PropertyDeclarations, PropertyValues } from 'lit';
import { WinElement } from './win-element.js';
import { PressRegion } from './press-region.js';
import { pressUpDownChevron, turnUpDownChevron } from './animated-chevron-up-down.js';

/** The ExpandDown / ExpandUp and CollapseUp / CollapseDown storyboards' key splines. */
const EXPAND = { duration: 333, easing: 'cubic-bezier(0, 0, 0, 1)' };
const COLLAPSE = { duration: 167, easing: 'cubic-bezier(1, 1, 0, 1)' };

const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * What WinUI's Expander does, for Expander and the toolkit's SettingsExpander, whose
 * template is an Expander: the header's input, the content's slide and the chevron's turn.
 *
 * A subclass renders, in its shadow tree, the focusable `.surface` of the header, the
 * `.clip` around the `.content` that shows while `_contentShown`, and the `.chevron`.
 */
export abstract class ExpanderBase extends WinElement {
  static override properties: PropertyDeclarations = {
    header: { type: String, reflect: true },
    expanded: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
    _contentShown: { state: true },
    _pressed: { state: true },
  };

  /** The header text. For anything richer use the `header` slot. */
  declare header: string | undefined;
  /** Whether the content shows (WinUI's IsExpanded). */
  declare expanded: boolean;
  /** Disables the header, and the content with it. */
  declare disabled: boolean;
  /** @internal */
  declare protected _contentShown: boolean;
  /** @internal */
  declare protected _pressed: boolean;

  /** @internal */
  protected readonly press = new PressRegion({
    surface: () => this.surface,
    disabled: () => this.disabled,
    pressed: (on) => this.#setPressed(on),
    click: () => (this.expanded = !this.expanded),
  });

  #slide: Animation | null = null;
  #chevronAnimations: Animation[] = [];
  /** The chevron still shows its pressed offset: the release waits for a click to follow. */
  #chevronPressed = false;
  #releaseTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    super();
    this.header = undefined;
    this.expanded = false;
    this.disabled = false;
    this._contentShown = false;
    this._pressed = false;
  }

  /** @internal Whether the content goes above the header. */
  protected get opensUp(): boolean {
    return false;
  }

  /** @internal Whether a child in this slot is part of the header rather than the content. */
  protected abstract inHeader(slot: string): boolean;

  /** @internal The header's focusable element. */
  protected get surface(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.surface') ?? null;
  }

  /** Focus the header, the expander's one tab stop of its own. */
  override focus(options?: FocusOptions): void {
    this.surface?.focus(options);
  }

  override blur(): void {
    this.surface?.blur();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.press.end();
    this.#restChevron();
    // An interrupted collapse ends here: nobody sees the rest of it.
    this.#endSlide();
    this._contentShown = this.expanded;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('expanded')) {
      if (this.hasUpdated && changed.get('expanded') !== this.expanded) {
        if (this.expanded) this.dispatchEvent(new Event('expanding'));
        else this.#rescueFocus();
      }
      // Closing keeps the content until its slide ends (see updated).
      if (this.expanded || !this.hasUpdated) this._contentShown = this.expanded;
    }
    if (changed.has('disabled') && this.disabled) this.press.end();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);
    if (changed.has('disabled') && this.disabled) this.#restChevron();
    const toggled = changed.has('expanded') && changed.get('expanded') === !this.expanded;
    if (!toggled) return;
    this.#turnChevron();
    this.#slideContent();
    if (!this.expanded) this.dispatchEvent(new Event('collapsed'));
  }

  /** Closing hides the content: focus inside it goes to the header rather than nowhere. */
  #rescueFocus(): void {
    const active = (this.getRootNode() as Document | ShadowRoot).activeElement;
    if (!active || active === this || !this.contains(active)) return;
    let child: Element = active;
    while (child.parentElement && child.parentElement !== this) child = child.parentElement;
    if (!this.inHeader(child.slot)) this.surface?.focus({ preventScroll: true });
  }

  // --- Motion ----------------------------------------------------------------------

  /**
   * Slide the content in from, or out behind, the header's edge by its own height. The
   * layout takes the content's full height for as long as it is there, as in WinUI.
   */
  #slideContent(): void {
    this.#endSlide();
    const content = this.renderRoot.querySelector<HTMLElement>('.content');
    const height = content?.offsetHeight ?? 0;
    const still = !content || !height || typeof content.animate !== 'function' || reducedMotion();
    if (still) {
      this._contentShown = this.expanded;
      return;
    }
    const away = { transform: `translateY(${this.opensUp ? height : -height}px)` };
    const rest = { transform: 'translateY(0)' };
    const slide = this.expanded
      ? content.animate([away, rest], EXPAND)
      : content.animate([rest, away], { ...COLLAPSE, fill: 'forwards' });
    this.#slide = slide;
    this.#clipSliding(true);
    slide.onfinish = () => {
      if (this.#slide !== slide) return;
      if (this.expanded) {
        this.#endSlide();
        return;
      }
      // Hide the content before its forwards fill goes, so it does not flash back.
      this._contentShown = false;
      void this.updateComplete.then(() => {
        if (this.#slide === slide) this.#endSlide();
        else slide.cancel();
      });
    };
  }

  #endSlide(): void {
    this.#slide?.cancel();
    this.#slide = null;
    this.#clipSliding(false);
  }

  #clipSliding(on: boolean): void {
    this.renderRoot?.querySelector('.clip')?.classList.toggle('sliding', on);
  }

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
    this.#chevronAnimations = turnUpDownChevron(this.#chevron, this.expanded !== this.opensUp, pressed);
  }

  #setPressed(on: boolean): void {
    if (on === this._pressed) return;
    this._pressed = on;
    clearTimeout(this.#releaseTimer);
    if (on) {
      if (this.#chevronPressed) return;
      this.#restChevron();
      this.#chevronPressed = true;
      this.#chevronAnimations = pressUpDownChevron(this.#chevron, this.expanded !== this.opensUp);
    } else {
      // A click that follows the release turns the chevron from its pressed place; a
      // release without one has no transition in the visual source and drops to rest.
      this.#releaseTimer = setTimeout(() => this.#chevronPressed && this.#restChevron(), 50);
    }
  }
}
