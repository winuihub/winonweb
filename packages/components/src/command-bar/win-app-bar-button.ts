import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { WinButtonBase } from '../base/button-base.js';
import { roundUpWidths } from '../base/layout-round.js';
import { WinElement } from '../base/win-element.js';
import { appBarButtonStyles } from './app-bar-button.styles.js';

/** Where a command's label goes (WinUI CommandBarLabelPosition on AppBarButton.LabelPosition). */
export type AppBarLabelPosition = 'default' | 'collapsed';

/**
 * Where a command bar has put a command, and how its "..." menu is laid out. Set by the bar.
 * @internal
 */
export interface AppBarPlacement {
  /** In the "..." menu (WinUI IsInOverflow) rather than in the bar. */
  overflow: boolean;
  /** In the bar: the label under the icon, to its right, or not shown. */
  position: 'bottom' | 'right' | 'collapsed';
  /** In a closed bar whose labels go under the icons: the label is not shown (WinUI Compact). */
  compact: boolean;
  /** In the menu: some command has a check mark, some an icon, some a shortcut. */
  checks: boolean;
  icons: boolean;
  accelerators: boolean;
}

/** What a command fires when the bar has to lay it out again. @internal */
export const APP_BAR_CHANGE = 'win-app-bar-change';
/** The event, made here so that it is not listed as one of the element's own. */
const relayoutEvent = (): Event => new Event(APP_BAR_CHANGE, { bubbles: true });

const STANDALONE: AppBarPlacement = {
  overflow: false,
  position: 'bottom',
  compact: false,
  checks: false,
  icons: false,
  accelerators: false,
};

/**
 * A command in a `win-command-bar` (WinUI AppBarButton).
 *
 * @summary A command in a command bar: an icon with a label under it or beside it, or a row of the "..." menu. Matches WinUI's AppBarButton.
 *
 * ```html
 * <win-app-bar-button icon="&#xE710;" label="Add"></win-app-bar-button>
 * ```
 *
 * The command bar decides how it looks: the label under the icon, beside it or hidden, and a row
 * with the label first when it is in the "..." menu. Outside a command bar it is a 68 by 64 button
 * with the label under the icon.
 *
 * @slot icon - An icon of your own (an `<svg>` or `<img>`, 16 by 16) in place of the `icon` glyph.
 *
 * @csspart base - The background (WinUI's AppBarButtonInnerBorder).
 * @csspart icon - The icon.
 * @csspart label - The label.
 * @csspart accelerator - The shortcut text, shown in the "..." menu.
 *
 * @cssstate overflow - In the "..." menu.
 * @cssstate compact - In a closed bar, with the label hidden.
 * @cssstate label-right - The label is beside the icon.
 * @cssstate label-collapsed - The label is not shown.
 * @cssstate pressed - Held down with Space or Enter.
 *
 * @fires click - The command was chosen, by pointer, Enter or Space. A command bar closes.
 */
export class WinAppBarButton extends WinButtonBase {
  static override styles = [WinElement.styles, appBarButtonStyles];

  static override properties: PropertyDeclarations = {
    label: { type: String, reflect: true },
    icon: { type: String, reflect: true },
    accelerator: { type: String, reflect: true },
    labelPosition: { type: String, reflect: true, attribute: 'label-position' },
    dynamicOverflowOrder: { type: Number, reflect: true, attribute: 'dynamic-overflow-order' },
    _hasIconSlot: { state: true, attribute: false },
  };

  /** The text of the command (WinUI Label). It is also its accessible name. */
  declare label: string;
  /** A Segoe Fluent Icons glyph, such as `` for Add (WinUI Icon, a FontIcon). The `icon` slot overrides it. */
  declare icon: string | undefined;
  /**
   * Shortcut text, such as "Ctrl+N" (WinUI KeyboardAcceleratorTextOverride): shown in the "..." menu, and in a
   * tooltip on the bar, "Add (Ctrl+N)", unless the command has a tooltip of its own. It is display only.
   */
  declare accelerator: string | undefined;
  /** `collapsed` hides the label in the bar whatever the bar's `default-label-position` (WinUI LabelPosition). */
  declare labelPosition: AppBarLabelPosition;
  /**
   * When the bar is too narrow, the order in which commands go into the "..." menu: 1 first, then
   * 2, and so on; commands with the same number go together. Commands without one go last, from
   * the end of the bar (WinUI DynamicOverflowOrder).
   */
  declare dynamicOverflowOrder: number | undefined;
  declare private _hasIconSlot: boolean;

  #placement: AppBarPlacement = STANDALONE;
  #settled = false;

  constructor() {
    super();
    this.label = '';
    this.labelPosition = 'default';
    this._hasIconSlot = false;
    this.internals.role = 'button';
    // Before the tooltip's own listeners, which are added when it is rendered.
    this.addEventListener('pointerenter', this.#onTooltip);
    this.addEventListener('focusin', this.#onTooltip);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    document.fonts?.addEventListener('loadingdone', this.#onFonts);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.fonts?.removeEventListener('loadingdone', this.#onFonts);
  }

  /** Where the bar has put it. @internal */
  get placement(): AppBarPlacement {
    return this.#placement;
  }

  /** Whether it has an icon, a glyph or slotted. @internal */
  get hasIcon(): boolean {
    return !!this.icon || this._hasIconSlot;
  }

  /** Whether it shows a check mark in the "..." menu. @internal */
  get needsCheck(): boolean {
    return false;
  }

  /**
   * Lay it out where a command bar has put it.
   * @internal
   */
  place(placement: AppBarPlacement): void {
    const { overflow, position } = placement;
    if (overflow !== this.#placement.overflow) this.requestUpdate(); // the tooltip is the bar's only
    this.#placement = placement;
    const collapsed = position === 'collapsed' || this.labelPosition === 'collapsed';
    this.setState('overflow', overflow);
    this.setState('compact', !overflow && placement.compact && !collapsed && position === 'bottom');
    this.setState('label-right', !overflow && position === 'right' && !collapsed);
    this.setState('label-collapsed', !overflow && collapsed);
    this.setState('checks', overflow && placement.checks);
    this.setState('icons', overflow && placement.icons);
    this.setState('accelerators', overflow && placement.accelerators);
    this.syncRole();
    this.#syncName();
    // Beside the icon the label's width is the button's: round it now that it shows.
    if (!overflow && position === 'right') this.roundText();
  }

  /**
   * Round the label's width up to the device pixel grid, as WinUI lays out text: a row of commands
   * with labels beside their icons then ends where WinUI's does.
   * @internal
   */
  roundText(): void {
    roundUpWidths([this.renderRoot?.querySelector<HTMLElement>('.text'), this.renderRoot?.querySelector<HTMLElement>('.accelerator')]);
  }

  /** The width of its shortcut text, rounded up as WinUI does. @internal */
  get acceleratorWidth(): number {
    const el = this.renderRoot?.querySelector<HTMLElement>('.accelerator');
    if (!el || !this.accelerator) return 0;
    el.style.minWidth = '';
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().width;
  }

  override render() {
    return html`<span part="base" class="base"><span class="focus-ring"></span></span>
      <span part="check" class="check" aria-hidden="true">${this.renderCheck()}</span>
      <span part="icon" class="icon" aria-hidden="true"
        ><slot name="icon" @slotchange=${this.#onIconSlotChange}>${this.icon ?? nothing}</slot></span
      >
      <span part="label" class="label"><span class="text">${this.label}</span></span>
      <span part="accelerator" class="accelerator" aria-hidden="true">${this.accelerator ?? ''}</span>
      ${this.accelerator && !this.#placement.overflow
        ? html`<win-tooltip>${`${this.label} (${this.accelerator})`.trim()}</win-tooltip>`
        : nothing}`;
  }

  protected renderCheck(): unknown {
    return nothing;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('icon') || changed.has('_hasIconSlot')) this.setState('has-icon', this.hasIcon);
    if (changed.has('label') || changed.has('accelerator')) this.#syncName();
    if (changed.has('label') || changed.has('accelerator')) this.roundText();
    if (changed.has('labelPosition') && changed.get('labelPosition') !== undefined) this.place(this.#placement);
    // A change that alters its size, or what the bar's menu needs, is the bar's to lay out.
    const relayout = ['label', 'icon', '_hasIconSlot', 'accelerator', 'labelPosition', 'dynamicOverflowOrder', 'checked'];
    if (this.#settled && relayout.some((p) => changed.has(p))) {
      this.dispatchEvent(relayoutEvent());
    }
    this.#settled = true;
  }

  /** Its role: a button in the bar, a menu item in the "..." menu. */
  protected syncRole(): void {
    this.internals.role = this.#placement.overflow ? 'menuitem' : 'button';
  }

  /**
   * In the bar the label may be hidden (closed, or collapsed), so it is the name. In the menu the
   * row's own text is, as for a menu item, and the shortcut is a key shortcut (UIA AcceleratorKey).
   */
  #syncName(): void {
    this.internals.ariaLabel = this.#placement.overflow ? null : this.label || null;
    this.internals.ariaKeyShortcuts = this.accelerator ? this.accelerator.replace(/\bCtrl\b/gi, 'Control') : null;
  }

  #onIconSlotChange(e: Event): void {
    this._hasIconSlot = (e.target as HTMLSlotElement).assignedNodes({ flatten: false }).length > 0;
  }

  /** A tooltip that the page gave the command goes first (AppBarButton's m_ownsToolTip). */
  readonly #onTooltip = (): void => {
    const tooltip = this.renderRoot?.querySelector('win-tooltip');
    if (!tooltip) return;
    const root = this.getRootNode() as Document | ShadowRoot;
    const ids = this.getAttribute('aria-describedby')?.split(/\s+/) ?? [];
    tooltip.disabled = !!this.title || ids.some((id) => root.getElementById?.(id)?.localName === 'win-tooltip');
  };

  readonly #onFonts = (): void => {
    this.roundText();
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'win-app-bar-button': WinAppBarButton;
  }
}
