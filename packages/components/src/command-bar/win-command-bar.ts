import { html, LitElement, type PropertyValues } from 'lit';
import { focusPath } from '../base/flyout-base.js';
import { inverted } from '../base/inverted.js';
import { ceilToDevicePixel, snapToDevicePixel } from '../base/layout-round.js';
import { movedSince } from '../base/moved.js';
import { WinElement } from '../base/win-element.js';
import { commandBarStyles } from './command-bar.styles.js';
import { APP_BAR_CHANGE, WinAppBarButton, type AppBarPlacement } from './win-app-bar-button.js';
import { WinAppBarSeparator } from './win-app-bar-separator.js';

/** Segoe Fluent Icons More, the glyph of WinUI's MoreButton. */
const MORE_GLYPH = '';

/** The width of the "..." button (AppBarExpandButtonThemeWidth). */
const MORE_WIDTH = 48;
/** The width of its column when it is not shown (AppBarMoreButtonColumnMinWidth). */
const MORE_COLUMN_MIN = 6;
/** The bar's Padding start. */
const PADDING_START = 4;
/** AppBarThemeCompactHeight. */
const COMPACT_HEIGHT = 48;
/** At most this wide a window, the menu is as wide as the window (CommandBarOverflowMaxWidth). */
const OVERFLOW_MAX_WIDTH = 480;

const supportsPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype;

export type CommandBarClosedDisplayMode = 'compact' | 'minimal' | 'hidden';
export type CommandBarLabelPosition = 'bottom' | 'right' | 'collapsed';
export type CommandBarOverflowButtonVisibility = 'auto' | 'visible' | 'collapsed';

type Command = WinAppBarButton | WinAppBarSeparator;
const isCommand = (el: Element): el is Command => el instanceof WinAppBarButton || el instanceof WinAppBarSeparator;
const isShown = (el: Element): boolean => !(el as HTMLElement).hidden;

/**
 * @internal
 * Which of the bar's commands go into the "..." menu so that the rest fit in `available`
 * (CommandBar::FindMovablePrimaryCommands in WinUI): those with the lowest DynamicOverflowOrder
 * first, all of one order together and the separators beside them; then, and when no command has
 * an order, from the end of the bar. A command goes as long as what is left is not narrower than
 * `available`.
 */
export function commandsToOverflow(
  commands: readonly { order: number; separator: boolean }[],
  widths: readonly number[],
  available: number,
): Set<number> {
  const moved = new Set<number>();
  let width = widths.reduce((sum, w) => sum + w, 0);
  const move = (i: number): void => {
    if (moved.has(i)) return;
    moved.add(i);
    width -= widths[i];
  };
  const isSeparator = (i: number): boolean => !!commands[i]?.separator;
  // The nearest command that is not a separator, from `i` on in one direction.
  const nonSeparator = (i: number, step: 1 | -1): number => {
    for (let j = i; j >= 0 && j < commands.length; j += step) if (!isSeparator(j)) return j;
    return -1;
  };
  const backward = (i: number): void => {
    if (i <= 0 || !isSeparator(i - 1)) return;
    const stop = nonSeparator(i - 1, -1);
    if (stop < 0) for (let j = i - 1; j >= 0; j--) move(j);
    else for (let j = i - 1; j > stop && j - stop > 1; j--) move(j);
  };
  const forward = (i: number): void => {
    if (!isSeparator(i + 1)) return;
    const stop = nonSeparator(i + 1, 1);
    if (stop < 0) for (let j = i + 1; j < commands.length; j++) move(j);
    else for (let j = i + 1; j < stop && stop - j > 1; j++) move(j);
    if (i === 0) move(i + 1);
    if (i > 0 && isSeparator(i - 1)) {
      move(i + 1);
      if (stop < 0) move(i - 1);
    }
  };

  const orders = [...new Set(commands.map((c) => c.order).filter((o) => o > 0))].sort((a, b) => a - b);
  if (orders.length) {
    for (const order of orders) {
      commands.forEach((c, i) => {
        if (c.order !== order) return;
        move(i);
        if (i > 0) backward(i);
        if (i < commands.length - 1) forward(i);
      });
      if (width < available) return moved;
    }
    for (let i = commands.length - 1; i >= 0 && width > available; i--) if (commands[i].order <= 0) move(i);
    return moved;
  }
  // From the end: the first command, too, when even it alone does not leave room for nothing else.
  let start = commands.length - 1;
  for (let i = commands.length - 1; i > 0; i--) {
    width -= widths[i];
    if (width < available) break;
    start--;
  }
  moved.clear();
  for (let i = start; i < commands.length; i++) moved.add(i);
  return moved;
}

/**
 * A WinUI CommandBar: a toolbar of commands, with more in a "..." menu.
 *
 * @summary A toolbar of commands: the main ones in the bar, the others in a "..." menu, and those that do not fit moved into that menu as the bar gets narrower. Matches WinUI's CommandBar.
 *
 * ```html
 * <win-command-bar aria-label="Document">
 *   <win-app-bar-button icon="&#xE710;" label="Add"></win-app-bar-button>
 *   <win-app-bar-button icon="&#xE70F;" label="Edit"></win-app-bar-button>
 *   <win-app-bar-separator></win-app-bar-separator>
 *   <win-app-bar-toggle-button icon="&#xE8DD;" label="Bold"></win-app-bar-toggle-button>
 *   <win-app-bar-button slot="secondary" icon="&#xE713;" label="Settings" accelerator="Ctrl+I"></win-app-bar-button>
 * </win-command-bar>
 * ```
 *
 * The commands are `win-app-bar-button`, `win-app-bar-toggle-button` and `win-app-bar-separator`
 * elements. Those with `slot="secondary"` are in the "..." menu (WinUI SecondaryCommands); the
 * others are in the bar (PrimaryCommands), on its end side. Anything with `slot="content"` goes
 * on its start side (Content).
 *
 * As in WinUI, the bar opens with the "..." button: the labels show under the icons and the menu
 * opens under the bar. Choosing a command closes it, and so does a press outside it unless it is
 * `sticky`. The bar is 48px tall in the page (24 with `closed-display-mode="minimal"`, 0 with
 * `hidden`); opened, it covers what follows.
 *
 * The "..." button has a tooltip, "See more" or "See less", and so has a command in the bar with an
 * `accelerator`: "Add (Ctrl+N)".
 *
 * It is a toolbar: give it an `aria-label`. Tab goes to each command, the arrow keys along the
 * bar, Down and Up from the "..." button into its menu (a `menu` of `menuitem` and
 * `menuitemcheckbox` elements), and Escape closes it.
 *
 * @slot - The commands in the bar (WinUI PrimaryCommands).
 * @slot secondary - The commands in the "..." menu (WinUI SecondaryCommands).
 * @slot content - Anything else, at the start of the bar (WinUI Content).
 *
 * @csspart bar - The bar (WinUI ContentRoot).
 * @csspart content - Around the `content` slot.
 * @csspart primary - The row of commands in the bar.
 * @csspart more - The "..." button.
 * @csspart overflow - The "..." menu.
 *
 * @fires open - The bar opened (WinUI Opened).
 * @fires close - The bar closed (WinUI Closed).
 */
export class WinCommandBar extends WinElement {
  static override styles = [WinElement.styles, commandBarStyles];
  static override shadowRootOptions: ShadowRootInit = { ...LitElement.shadowRootOptions, slotAssignment: 'manual' };

  static override properties = {
    open: { type: Boolean, reflect: true },
    sticky: { type: Boolean, reflect: true },
    closedDisplayMode: { type: String, reflect: true, attribute: 'closed-display-mode' },
    defaultLabelPosition: { type: String, reflect: true, attribute: 'default-label-position' },
    overflowButtonVisibility: { type: String, reflect: true, attribute: 'overflow-button-visibility' },
    dynamicOverflow: { attribute: 'no-dynamic-overflow', converter: inverted, reflect: true },
    moreLabel: { type: String, attribute: 'more-label' },
    seeMoreLabel: { type: String, attribute: 'see-more-label' },
    seeLessLabel: { type: String, attribute: 'see-less-label' },
  };

  /** Whether the bar is open: labels under the icons, and the "..." menu showing (WinUI IsOpen). */
  declare open: boolean;
  /** A press outside does not close it (WinUI IsSticky). */
  declare sticky: boolean;
  /** What a closed bar shows: the commands (`compact`), only the "..." button in a 24px strip (`minimal`), or nothing (`hidden`). WinUI ClosedDisplayMode. */
  declare closedDisplayMode: CommandBarClosedDisplayMode;
  /** Where the labels of the commands in the bar go: `bottom` (only while open), `right` or `collapsed`. WinUI DefaultLabelPosition. */
  declare defaultLabelPosition: CommandBarLabelPosition;
  /** Whether the "..." button shows: `auto` when there is something to show, `visible` or `collapsed`. WinUI OverflowButtonVisibility. */
  declare overflowButtonVisibility: CommandBarOverflowButtonVisibility;
  /** Commands that do not fit move into the "..." menu. The `no-dynamic-overflow` attribute turns this off (WinUI IsDynamicOverflowEnabled). */
  declare dynamicOverflow: boolean;
  /** Accessible name of the "..." button and its menu. Translate it with the page. */
  declare moreLabel: string;
  /** Tooltip of the "..." button while the bar is closed. */
  declare seeMoreLabel: string;
  /** Tooltip of the "..." button while the bar is open. */
  declare seeLessLabel: string;

  /** The bar's commands that are in the menu now, because they did not fit. */
  #moved: Element[] = [];
  #observer: ResizeObserver | null = null;
  readonly #mutations = new MutationObserver((records) => {
    if (records.some((r) => r.target === this || (r.target as Element).parentElement === this)) void this.#arrange();
  });
  #frame = 0;
  #shown = false;
  /** Whether it has moved since its menu opened. */
  #leftBehind: () => boolean = () => true;

  constructor() {
    super();
    this.open = false;
    this.sticky = false;
    this.closedDisplayMode = 'compact';
    this.defaultLabelPosition = 'bottom';
    this.overflowButtonVisibility = 'auto';
    this.dynamicOverflow = true;
    this.moreLabel = 'More options';
    this.seeMoreLabel = 'See more';
    this.seeLessLabel = 'See less';
    this.internals.role = 'toolbar';
    this.addEventListener('keydown', this.#onKeyDown);
    this.addEventListener('click', this.#onClick);
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener(APP_BAR_CHANGE, this.#queue);
  }

  /** The commands in the bar, wherever they are shown now (WinUI PrimaryCommands). */
  get primaryCommands(): Element[] {
    return [...this.children].filter((el) => !el.hasAttribute('slot'));
  }

  /** The commands in the "..." menu (WinUI SecondaryCommands). */
  get secondaryCommands(): Element[] {
    return [...this.children].filter((el) => el.getAttribute('slot') === 'secondary');
  }

  /** The commands of the bar that are in the "..." menu now, because they did not fit. */
  get overflowedCommands(): Element[] {
    return [...this.#moved];
  }

  override connectedCallback(): void {
    super.connectedCallback();
    document.fonts?.addEventListener('loadingdone', this.#queue);
    if (this.hasUpdated) this.#observe();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    document.fonts?.removeEventListener('loadingdone', this.#queue);
    this.#observer?.disconnect();
    this.#mutations.disconnect();
    cancelAnimationFrame(this.#frame);
    if (this.open) this.open = false;
    this.#hideOverflow();
  }

  override render() {
    return html`<div part="bar" class="bar">
        <div part="content" class="content"><slot name="content"></slot></div>
        <div part="primary" class="primary"><slot></slot></div>
        <button
          part="more"
          class="more"
          id="more"
          type="button"
          aria-label=${this.moreLabel}
          aria-haspopup="menu"
          aria-expanded=${this.open ? 'true' : 'false'}
          @click=${this.#onMoreClick}
        >
          <span class="more-base"><span class="focus-ring"></span><span class="dots" aria-hidden="true">${MORE_GLYPH}</span></span>
        </button>
        <win-tooltip for="more">${this.open ? this.seeLessLabel : this.seeMoreLabel}</win-tooltip>
      </div>
      <div part="overflow" class="overflow" popover="manual" role="menu" aria-label=${this.moreLabel}>
        <slot name="overflowed"></slot><win-app-bar-separator class="joint" hidden></win-app-bar-separator
        ><slot name="secondary"></slot>
      </div>`;
  }

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    this.#observe();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const layout = ['closedDisplayMode', 'defaultLabelPosition', 'overflowButtonVisibility', 'dynamicOverflow'];
    if (layout.some((p) => changed.has(p) && changed.get(p) !== undefined)) this.#layout();
    if (changed.has('open') && (changed.get('open') !== undefined || this.open)) {
      // The labels show or hide.
      this.#layout();
      if (this.open) this.#showOverflow();
      else this.#hideOverflow();
      if (this.open) this.dispatchEvent(new Event('open'));
      else this.dispatchEvent(new Event('close'));
    }
  }

  // --- Layout ----------------------------------------------------------------------------------

  get #bar(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.bar') ?? null;
  }

  get #more(): HTMLButtonElement | null {
    return this.renderRoot?.querySelector<HTMLButtonElement>('.more') ?? null;
  }

  get #overflow(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>('.overflow') ?? null;
  }

  #slot(name: string): HTMLSlotElement {
    return this.renderRoot.querySelector<HTMLSlotElement>(name ? `slot[name="${name}"]` : 'slot:not([name])')!;
  }

  #observe(): void {
    this.#observer ??= new ResizeObserver(() => this.#layout());
    this.#observer.observe(this);
    this.#observer.observe(this.renderRoot.querySelector('.content')!);
    this.#mutations.observe(this, { childList: true, subtree: true, attributeFilter: ['slot', 'hidden'] });
    void this.#arrange();
  }

  readonly #queue = (): void => {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => this.#layout());
  };

  /** Lay out once the commands have rendered. */
  async #arrange(): Promise<void> {
    const commands = [...this.children].filter(isCommand);
    await Promise.all(commands.map((c) => c.updateComplete));
    if (this.isConnected) this.#layout();
  }

  /** Put each command in the bar or in the menu, and lay both out. */
  #layout(): void {
    const bar = this.#bar;
    const more = this.#more;
    const overflow = this.#overflow;
    if (!bar || !more || !overflow) return;
    const content: Element[] = [];
    const primary: Element[] = [];
    const secondary: Element[] = [];
    for (const el of this.children) {
      const slot = el.getAttribute('slot');
      if (slot === 'content') content.push(el);
      else if (slot === 'secondary') secondary.push(el);
      else if (slot === null) primary.push(el);
    }
    const position = this.defaultLabelPosition ?? 'bottom';
    const inBar: AppBarPlacement = {
      overflow: false,
      position,
      compact: !this.open,
      checks: false,
      icons: false,
      accelerators: false,
    };

    // Everything in the bar, to measure it.
    this.#slot('content').assign(...content);
    this.#slot('').assign(...primary);
    for (const el of primary) if (isCommand(el)) el.place(inBar);
    const shownPrimary = primary.filter(isShown);
    const shownSecondary = secondary.filter(isShown);
    const bottomLabels = shownPrimary.some(
      (el) => el instanceof WinAppBarButton && position === 'bottom' && el.labelPosition !== 'collapsed',
    );
    const contentHeight = this.renderRoot.querySelector('.content')!.getBoundingClientRect().height;
    const moreShown = (overflowing: boolean): boolean => {
      const visibility = this.overflowButtonVisibility ?? 'auto';
      if (visibility !== 'auto') return visibility === 'visible';
      return (
        overflowing ||
        shownSecondary.length > 0 ||
        (this.closedDisplayMode ?? 'compact') !== 'compact' ||
        bottomLabels ||
        contentHeight > COMPACT_HEIGHT
      );
    };

    let moved: Element[] = [];
    if (this.dynamicOverflow && shownPrimary.length) {
      const widths = shownPrimary.map((el) => el.getBoundingClientRect().width);
      const contentWidth = this.renderRoot.querySelector('.content')!.getBoundingClientRect().width;
      const room = bar.getBoundingClientRect().width - PADDING_START - contentWidth;
      const total = widths.reduce((sum, w) => sum + w, 0);
      // Sums of fractions: a hundredth is not a lack of room.
      if (total > room - (moreShown(false) ? MORE_WIDTH : MORE_COLUMN_MIN) + 0.01) {
        const commands = shownPrimary.map((el) => ({
          order: (isCommand(el) && el.dynamicOverflowOrder) || 0,
          separator: el instanceof WinAppBarSeparator,
        }));
        const out = commandsToOverflow(commands, widths, room - MORE_WIDTH + 0.01);
        moved = shownPrimary.filter((_, i) => out.has(i));
      }
    }
    this.#moved = moved;

    // A separator that goes is not shown in the menu (TrimPrimaryCommandSeparatorInOverflow).
    const overflowed = moved.filter((el) => !(el instanceof WinAppBarSeparator));
    this.#slot('').assign(...primary.filter((el) => !moved.includes(el)));
    this.#slot('overflowed').assign(...overflowed);
    this.#slot('secondary').assign(...secondary);
    const joint = this.renderRoot.querySelector<WinAppBarSeparator>('.joint')!;
    joint.hidden = !(overflowed.length && shownSecondary.length);

    const inMenu = [...overflowed, ...shownSecondary];
    const buttons = inMenu.filter((el): el is WinAppBarButton => el instanceof WinAppBarButton);
    const menu: AppBarPlacement = {
      overflow: true,
      position,
      compact: false,
      checks: buttons.some((b) => b.needsCheck),
      icons: buttons.some((b) => b.hasIcon),
      accelerators: buttons.some((b) => !!b.accelerator),
    };
    for (const el of [...overflowed, ...secondary]) if (isCommand(el)) el.place(menu);
    joint.place(menu);

    more.hidden = !moreShown(inMenu.length > 0);
    const rowHeight = Math.max(
      COMPACT_HEIGHT,
      contentHeight,
      this.renderRoot.querySelector('.primary')!.getBoundingClientRect().height,
    );
    bar.style.setProperty('--_open-h', `${rowHeight}px`);

    // What had the focus went into the closed menu: it goes on from the "..." button.
    const active = focusPath();
    if (!this.open && overflowed.some((el) => active.includes(el))) more.focus({ preventScroll: true });
    if (this.#shown) this.#placeOverflow();
  }

  // --- The "..." menu --------------------------------------------------------------------------

  get #menuItems(): WinAppBarButton[] {
    const slots = [this.#slot('overflowed'), this.#slot('secondary')];
    return slots
      .flatMap((s) => s.assignedElements())
      .filter((el): el is WinAppBarButton => el instanceof WinAppBarButton && isShown(el));
  }

  #showOverflow(): void {
    const overflow = this.#overflow;
    if (!overflow) return;
    const hasItems = this.#slot('overflowed').assignedElements().length + this.secondaryCommands.filter(isShown).length > 0;
    if (!hasItems) {
      this.#listen(true);
      return;
    }
    this.#shown = true;
    overflow.classList.add('open');
    if (supportsPopover && !overflow.matches(':popover-open')) overflow.showPopover();
    this.#placeOverflow();
    this.#listen(true);
  }

  #hideOverflow(): void {
    this.#listen(false);
    if (!this.#shown) return;
    this.#shown = false;
    const overflow = this.#overflow;
    if (!overflow) return;
    overflow.classList.remove('open', 'up');
    if (supportsPopover && overflow.matches(':popover-open')) overflow.hidePopover();
  }

  /** Lay the menu out and put it under the bar, its end edge on the bar's. */
  #placeOverflow(): void {
    const overflow = this.#overflow;
    const bar = this.#bar;
    if (!overflow || !bar) return;
    const items = this.#menuItems;
    for (const item of items) item.roundText();
    const accelerator = Math.max(0, ...items.map((item) => ceilToDevicePixel(item.acceleratorWidth)));
    overflow.style.setProperty('--_win-app-bar-accelerator-width', `${accelerator}px`);
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    overflow.classList.toggle('full', vw <= OVERFLOW_MAX_WIDTH);
    overflow.style.left = '0px';
    overflow.style.top = '0px';
    const { width: w, height: h } = overflow.getBoundingClientRect();
    const r = bar.getBoundingClientRect();
    const openHeight = parseFloat(bar.style.getPropertyValue('--_open-h')) || r.height;
    const rtl = getComputedStyle(this).direction === 'rtl';
    let left = rtl ? r.left : r.right - w;
    left = Math.max(0, Math.min(left, vw - w));
    const below = r.top + openHeight;
    const up = below + h > vh && r.top - h >= 0;
    const top = up ? r.top - h : below;
    overflow.style.left = `${snapToDevicePixel(left)}px`;
    overflow.style.top = `${snapToDevicePixel(top)}px`;
    overflow.classList.toggle('up', up);
  }

  #listening = false;

  #listen(on: boolean): void {
    if (on === this.#listening) return;
    this.#listening = on;
    if (on) this.#leftBehind = movedSince(this);
    const method = on ? 'addEventListener' : 'removeEventListener';
    document[method]('pointerdown', this.#onOutsidePointerDown as EventListener, true);
    document[method]('scroll', this.#onScroll, true);
    window[method]('resize', this.#onResize);
  }

  // --- Events ----------------------------------------------------------------------------------

  readonly #onMoreClick = async (): Promise<void> => {
    this.open = !this.open;
    if (!this.open) return;
    await this.updateComplete;
    this.#menuItems.find((item) => !item.isDisabled)?.focus();
  };

  /** A command was chosen: the bar closes (CommandBar::OnCommandExecution). */
  readonly #onClick = (e: MouseEvent): void => {
    const path = e.composedPath();
    const command = [...this.children].find(
      (el): el is WinAppBarButton => el instanceof WinAppBarButton && path.includes(el) && el.getAttribute('slot') !== 'content',
    );
    if (!command || command.isDisabled) return;
    setTimeout(() => {
      if (e.defaultPrevented || !this.open) return;
      const fromMenu = focusPath().some((n) => n === this.#overflow) || this.#menuItems.includes(command);
      this.open = false;
      if (fromMenu) this.#more?.focus({ preventScroll: true });
    });
  };

  readonly #onOutsidePointerDown = (e: PointerEvent): void => {
    if (this.sticky || e.composedPath().includes(this)) return;
    this.open = false;
  };

  readonly #onScroll = (e: Event): void => {
    if (e.composedPath().includes(this.#overflow!)) return;
    if (this.sticky) this.#placeOverflow();
    else if (this.#leftBehind()) this.open = false;
  };

  readonly #onResize = (): void => {
    if (this.#shown) this.#placeOverflow();
  };

  readonly #onFocusOut = (e: FocusEvent): void => {
    if (!this.open || this.sticky) return;
    const next = e.relatedTarget as Node | null;
    if (!next || this.contains(next) || this.shadowRoot?.contains(next)) return;
    this.open = false;
  };

  /** The bar's own Tab and arrow stops: its commands and the "..." button. */
  #barStops(): HTMLElement[] {
    const more = this.#more;
    const closedAway = !this.open && (this.closedDisplayMode ?? 'compact') !== 'compact';
    const commands = closedAway ? [] : (this.#slot('').assignedElements() as HTMLElement[]).filter(
      (el) => el instanceof WinAppBarButton && isShown(el) && !el.isDisabled,
    );
    return more && !more.hidden && !more.disabled ? [...commands, more] : commands;
  }

  readonly #onKeyDown = (e: KeyboardEvent): void => {
    if (e.defaultPrevented) return;
    const path = e.composedPath();
    const overflow = this.#overflow!;
    const more = this.#more!;
    const inMenu = path.includes(overflow);
    if (e.key === 'Escape' && this.open) {
      e.preventDefault();
      const focusInside = focusPath().includes(this);
      this.open = false;
      if (focusInside) more.focus({ preventScroll: true });
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (inMenu) {
      this.#onMenuKey(e, path);
      return;
    }
    if (this.secondaryCommands.concat([...this.children].filter((c) => c.getAttribute('slot') === 'content')).some((c) => path.includes(c))) return;
    const stops = this.#barStops();
    const at = stops.findIndex((stop) => path.includes(stop));
    if (at < 0) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (e.shiftKey) return;
      const rtl = getComputedStyle(this).direction === 'rtl';
      const next = stops[at + ((e.key === 'ArrowRight') !== rtl ? 1 : -1)];
      e.preventDefault();
      next?.focus();
      return;
    }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && stops[at] === more) {
      e.preventDefault();
      void this.#openToItem(e.key === 'ArrowDown' ? 'first' : 'last');
    }
  };

  async #openToItem(which: 'first' | 'last'): Promise<void> {
    if (!this.open) {
      this.open = true;
      await this.updateComplete;
    }
    const items = this.#menuItems.filter((item) => !item.isDisabled);
    (which === 'first' ? items[0] : items.at(-1))?.focus();
  }

  #onMenuKey(e: KeyboardEvent, path: EventTarget[]): void {
    const items = this.#menuItems.filter((item) => !item.isDisabled);
    const at = items.findIndex((item) => path.includes(item));
    const more = this.#more!;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = items[at + (e.key === 'ArrowDown' ? 1 : -1)];
      (next ?? more).focus();
      return;
    }
    // The menu is one Tab stop (TabNavigation Once): Tab goes back to the bar.
    if (e.key === 'Tab' && !this.sticky) {
      const stops = this.#barStops();
      const next = e.shiftKey ? stops.at(-1) : stops[0];
      if (!next) return;
      e.preventDefault();
      next.focus();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-command-bar': WinCommandBar;
  }
}
