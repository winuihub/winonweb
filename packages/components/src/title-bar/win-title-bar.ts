import { html, nothing, type PropertyDeclarations, type PropertyValues, type TemplateResult } from 'lit';
import { LayoutRounding } from '../base/layout-rounding.js';
import { WinElement } from '../base/win-element.js';
import { animatePaneIcon, backIcon, menuIcon, type PaneIcon } from '../navigation-view/navigation-view-icons.js';
import { titleBarStyles } from './title-bar.styles.js';

type Slot = 'left-header' | 'icon' | '' | 'right-header';

/**
 * A WinUI TitleBar: the row at the top of an app with its name, and room for a search box and the person's picture.
 *
 * @summary The top row of an app: Back, the menu button, the name, a search box and more. Matches WinUI's TitleBar.
 *
 * ```html
 * <win-title-bar heading="Mail" subtitle="Preview" back-button-visible pane-toggle-button-visible>
 *   <img slot="icon" src="mail.svg" alt="" />
 *   <win-auto-suggest-box placeholder="Search" style="width: 300px"></win-auto-suggest-box>
 *   <win-button slot="right-header">Sign in</win-button>
 * </win-title-bar>
 * ```
 *
 * The buttons only tell that they were pressed. What they do is up to the app:
 *
 * ```js
 * bar.addEventListener('backrequested', () => history.back());
 * bar.addEventListener('panetogglerequested', () => (navigation.paneOpen = !navigation.paneOpen));
 * ```
 *
 * It is 32 high, and 48 with content or a header. When the content does not fit, the title and the
 * subtitle make way for it. Like WinUI's it grays out while the window is not the active one.
 *
 * **In an installed web app** it can be the real title bar of the window. Put
 * `"display_override": ["window-controls-overlay"]` in the app's manifest: the bar then keeps clear of the
 * window's own buttons, and drags the window. Electron's `titleBarOverlay` works the same way. Controls in
 * the slots take clicks as usual, and do not drag.
 *
 * It is a `banner`, the landmark for the top of a page, with the `heading` for its name, or an
 * `aria-label`.
 *
 * @slot - What is in the middle, such as a search box or tabs (WinUI's Content). Give it a width.
 * @slot left-header - What comes before the icon and the title (WinUI's LeftHeader).
 * @slot icon - The app's icon, 16 wide and high: an image, an SVG or a glyph of the icon font (WinUI's IconSource).
 * @slot right-header - What is at the end, such as the person's picture (WinUI's RightHeader).
 *
 * @csspart back-button - The back button.
 * @csspart pane-toggle-button - The button that opens and closes a navigation pane.
 * @csspart title - The title.
 * @csspart subtitle - The subtitle.
 *
 * @cssstate compact - The content does not fit beside the title, which is hidden.
 * @cssstate expanded - It has content or a header, and is 48 high.
 * @cssstate inactive - The window is not the active one.
 *
 * @fires {Event} backrequested - The back button was pressed (WinUI's BackRequested).
 * @fires {Event} panetogglerequested - The pane button was pressed (WinUI's PaneToggleRequested).
 */
export class WinTitleBar extends WinElement {
  static override styles = [WinElement.styles, titleBarStyles];

  static override properties: PropertyDeclarations = {
    heading: { type: String, reflect: true },
    subtitle: { type: String, reflect: true },
    backButtonVisible: { type: Boolean, attribute: 'back-button-visible', reflect: true },
    backButtonDisabled: { type: Boolean, attribute: 'back-button-disabled', reflect: true },
    paneToggleButtonVisible: { type: Boolean, attribute: 'pane-toggle-button-visible', reflect: true },
    backLabel: { type: String, attribute: 'back-label' },
    paneToggleLabel: { type: String, attribute: 'pane-toggle-label' },
  };

  /** The name of the app or window (WinUI's Title). */
  declare heading: string | undefined;
  /** What comes after the title, such as "Preview" (WinUI's Subtitle). */
  declare subtitle: string | undefined;
  /** Whether the back button shows (WinUI's IsBackButtonVisible). */
  declare backButtonVisible: boolean;
  /** Grays out the back button, for when there is no page to go back to. */
  declare backButtonDisabled: boolean;
  /** Whether the button for a navigation pane shows (WinUI's IsPaneToggleButtonVisible). */
  declare paneToggleButtonVisible: boolean;
  /** Name and tooltip of the back button, for other languages. */
  declare backLabel: string;
  /** Name and tooltip of the pane button, for other languages. */
  declare paneToggleLabel: string;

  /** The width that the bar needs to show its title and its content. */
  #needed = 0;
  #compact = false;
  readonly #rounding = new LayoutRounding(this, '.text', { widths: '.text' });
  readonly #resized = new ResizeObserver(() => {
    this.#fit();
    // The rounded width of a text would keep it from being cut off in a narrower bar.
    this.#rounding.queue();
  });

  constructor() {
    super();
    this.backButtonVisible = false;
    this.backButtonDisabled = false;
    this.paneToggleButtonVisible = false;
    this.backLabel = 'Back';
    this.paneToggleLabel = 'Toggle Navigation';
    this.internals.role = 'banner';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('focus', this.#onWindowFocus);
    window.addEventListener('blur', this.#onWindowBlur);
    this.#resized.observe(this);
    if (this.hasUpdated) this.#observeParts();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('focus', this.#onWindowFocus);
    window.removeEventListener('blur', this.#onWindowBlur);
    this.#resized.disconnect();
  }

  override render() {
    const oneButton = this.backButtonVisible !== this.paneToggleButtonVisible;
    const content = this.#has('');
    const slot = (name: Exclude<Slot, ''>) =>
      html`<div class=${name} ?hidden=${!this.#has(name)}><slot name=${name} @slotchange=${this.#onSlotChange}></slot></div>`;
    const text = (part: string, value: string | undefined) =>
      value ? html`<span part=${part} class="text ${part} ${content ? 'with-content' : ''}">${value}</span>` : nothing;
    return html`${this.backButtonVisible
        ? this.#renderButton('back', 'back-button', 'back', this.backLabel, backIcon, this.backButtonDisabled)
        : nothing}
      ${this.paneToggleButtonVisible
        ? this.#renderButton('menu', 'pane-toggle-button', 'pane-toggle', this.paneToggleLabel, menuIcon, false)
        : nothing}
      ${slot('left-header')}
      <div class="space ${oneButton ? 'near' : ''}"></div>
      ${slot('icon')} ${text('title', this.heading)} ${text('subtitle', this.subtitle)}
      <div class="content">
        <div class="presenter" ?hidden=${!content}><slot @slotchange=${this.#onSlotChange}></slot></div>
      </div>
      ${slot('right-header')}
      <div class="drag"></div>`;
  }

  #renderButton(icon: PaneIcon, part: string, classes: string, label: string, shape: TemplateResult, disabled: boolean): TemplateResult {
    return html`<button
        part=${part}
        id=${part}
        class="button ${classes}"
        type="button"
        ?disabled=${disabled}
        aria-label=${label}
        data-icon=${icon}
        @click=${() => this.#emit(icon === 'back' ? 'backrequested' : 'panetogglerequested')}
        @pointerdown=${this.#onPress}
        @pointerup=${this.#onRelease}
        @pointerleave=${this.#onRelease}
        @pointercancel=${this.#onRelease}
        @keydown=${this.#onPress}
        @keyup=${this.#onRelease}
        @blur=${this.#onRelease}
      >
        <span class="focus-ring"></span>
        <svg viewBox="-8 -8 16 16" aria-hidden="true" focusable="false">${shape}</svg>
      </button>
      <win-tooltip for=${part}>${label}</win-tooltip>`;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    this.setState('expanded', this.#has('') || this.#has('left-header') || this.#has('right-header'));
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.#observeParts();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    // A role that has a name of its own on the host goes first.
    this.internals.ariaLabel = this.heading || null;
    // What is in the bar may need another width now.
    this.#setCompact(false);
    this.#fit();
  }

  // --- Slots -------------------------------------------------------------------------------

  #has(slot: Slot): boolean {
    return [...this.childNodes].some((n) =>
      n instanceof Element ? n.slot === slot : slot === '' && n.nodeType === Node.TEXT_NODE && !!n.textContent?.trim(),
    );
  }

  readonly #onSlotChange = (): void => this.requestUpdate();

  // --- Compact -----------------------------------------------------------------------------

  #observeParts(): void {
    for (const part of this.renderRoot.querySelectorAll('.presenter, .left-header, .right-header')) this.#resized.observe(part);
  }

  #setCompact(on: boolean): void {
    this.#compact = on;
    this.setState('compact', on);
  }

  /** The title hides when the content is as wide as the room for it, and comes back as soon as both fit. */
  #fit(): void {
    if (!this.hasUpdated) return;
    const width = this.clientWidth;
    if (this.#compact) {
      if (width <= this.#needed) return;
      this.#setCompact(false);
    }
    const presenter = this.renderRoot.querySelector<HTMLElement>('.presenter')!;
    if (presenter.hidden || !width) return;
    const room = presenter.parentElement!.getBoundingClientRect().width;
    const content = presenter.getBoundingClientRect().width;
    if (content < room) return;
    this.#needed = width + content - room;
    this.#setCompact(true);
  }

  // --- The window --------------------------------------------------------------------------

  readonly #onWindowFocus = (): void => this.setState('inactive', false);

  readonly #onWindowBlur = (): void => {
    // A frame in the page may have taken the focus: the window is still the active one.
    setTimeout(() => this.setState('inactive', !document.hasFocus()));
  };

  // --- Buttons -----------------------------------------------------------------------------

  #onPress(e: Event): void {
    const button = e.currentTarget as HTMLElement;
    if (e instanceof KeyboardEvent && (e.repeat || (e.key !== ' ' && e.key !== 'Enter'))) return;
    if (e instanceof PointerEvent && e.button !== 0) return;
    if (e instanceof KeyboardEvent && e.key === ' ') button.classList.add('pressed');
    animatePaneIcon(button, button.dataset.icon as PaneIcon, true);
  }

  #emit(name: string): void {
    this.dispatchEvent(new Event(name));
  }

  #onRelease(e: Event): void {
    const button = e.currentTarget as HTMLElement;
    button.classList.remove('pressed');
    animatePaneIcon(button, button.dataset.icon as PaneIcon, false);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-title-bar': WinTitleBar;
  }
}
