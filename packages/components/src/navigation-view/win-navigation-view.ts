import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { inverted } from '../base/inverted.js';
import { WinElement } from '../base/win-element.js';
import { focusPath } from '../base/flyout-base.js';
import { flyoutSurfaceStyles } from '../flyout/flyout.styles.js';
import { NavigationPopup } from './navigation-popup.js';
import { animatePaneIcon, backIcon, menuIcon, type PaneIcon } from './navigation-view-icons.js';
import { navigationViewStyles } from './navigation-view.styles.js';
import { SelectionIndicator } from './selection-indicator.js';
import {
  entriesIn,
  isRtl,
  reducedMotion,
  type NavigationEntry,
  type NavigationEntryPosition,
  type NavigationItemOwner,
  type NavigationViewBackButton,
  type NavigationViewDisplayMode,
  type NavigationViewPaneDisplayMode,
} from './navigation-view-types.js';
import { WinNavigationViewItem } from './win-navigation-view-item.js';

const GLYPH_CLOSE = '\uE711';
const GLYPH_SEARCH = '\uE721';
const GLYPH_MORE = '\uE712';

type Mode = 'top' | NavigationViewDisplayMode;

/** SplitView's overlay pane, and NavigationView's own storyboards for the inline one. */
const OVERLAY_OPEN = { duration: 350, easing: 'cubic-bezier(0.1, 0.9, 0.2, 1)' };
const OVERLAY_CLOSE = { duration: 120, easing: 'cubic-bezier(0.1, 0.9, 0.2, 1)' };
const INLINE = { duration: 200, easing: 'cubic-bezier(0, 0.35, 0.15, 1)' };

/** The separator over the footer menu: 1 DIP, Margin 0,3,0,4, and 2 more below. */
const SPLIT_HEIGHT = 10;
/** The overflow ("More") button. */
const MORE_WIDTH = 40;

export interface NavigationViewItemInvokedDetail {
  item: WinNavigationViewItem;
  isSettings: boolean;
}
export interface NavigationViewSelectionChangedDetail {
  item: WinNavigationViewItem | null;
  previous: WinNavigationViewItem | null;
  isSettings: boolean;
  /**
   * How the new page should come in, for `pageTransition()` of `@winonweb/tokens/motion` (WinUI's
   * RecommendedNavigationTransitionInfo): with the pane at the top from the side the item is on, else from below.
   */
  transition: 'entrance' | 'from-left' | 'from-right';
}

/** Where things were before a change, for the animations that follow it. */
interface Before {
  entries: Map<NavigationEntry, DOMRect>;
  indicator: DOMRect | null;
}

const isItem = (el: unknown): el is WinNavigationViewItem => el instanceof WinNavigationViewItem;

const outerWidth = (el: Element): number => {
  const style = getComputedStyle(el);
  const width = el.getBoundingClientRect().width;
  return width ? width + parseFloat(style.marginLeft) + parseFloat(style.marginRight) : 0;
};

/**
 * A WinUI NavigationView: an app's top-level navigation, in a pane at the side or along the
 * top, around the page it navigates.
 *
 * @summary App navigation that adapts to its width: a full pane, a strip of icons, a menu button, or a bar on top.
 *
 * ```html
 * <win-navigation-view header="Home">
 *   <win-navigation-view-item slot="menu" icon="&#xE80F;" selected>Home</win-navigation-view-item>
 *   <win-navigation-view-item slot="menu" icon="&#xE77B;">Account</win-navigation-view-item>
 *   <p>The page</p>
 * </win-navigation-view>
 * ```
 *
 * It fills its parent, so give the parent (or the view) a height. In the default `auto`
 * mode the pane is open from 1008 wide (its own width, not the window's), a strip of icons
 * from 641 and a menu button below that.
 *
 * @slot - The page (WinUI's Content).
 * @slot menu - The pane's items, headers and separators (WinUI's MenuItems).
 * @slot footer-menu - Items at the end of the pane (WinUI's FooterMenuItems).
 * @slot header - Rich header content; overrides the `header` attribute.
 * @slot auto-suggest-box - A search box for the pane (WinUI's AutoSuggestBox).
 * @slot pane-header - Beside the menu button, or before the items on top (WinUI's PaneHeader).
 * @slot pane-custom-content - Between the pane's header and its items (WinUI's PaneCustomContent).
 * @slot pane-footer - Above the footer items (WinUI's PaneFooter). Items here are never selected: handle their `click`.
 *
 * @csspart pane - The pane.
 * @csspart back-button - The back button.
 * @csspart close-button - The button that replaces it while a minimal pane is open.
 * @csspart toggle-button - The menu button.
 * @csspart more-button - The top pane's overflow button.
 * @csspart content - The surface around the header and the page.
 * @csspart header - The header.
 * @csspart body - The page's box; it scrolls.
 *
 * @fires {CustomEvent<NavigationViewItemInvokedDetail>} iteminvoked - An item was pressed, selected or not. `detail`: `{ item, isSettings }`.
 * @fires {CustomEvent<NavigationViewSelectionChangedDetail>} selectionchanged - Another item is selected. `detail`: `{ item, previous, isSettings, transition }`, the last for `pageTransition()` of `@winonweb/tokens/motion`.
 * @fires backrequested - The back button was pressed.
 * @fires {CustomEvent<{ displayMode: NavigationViewDisplayMode }>} displaymodechanged - The layout in effect changed. `detail`: `{ displayMode }`.
 * @fires paneopening - The pane is about to open.
 * @fires paneopened - The pane has opened.
 * @fires paneclosing - The pane is about to close. Cancelable, unless the width or the mode closes it.
 * @fires paneclosed - The pane has closed.
 * @fires {CustomEvent<{ item: WinNavigationViewItem }>} expanding - An item is about to show its children. `detail`: `{ item }`.
 * @fires {CustomEvent<{ item: WinNavigationViewItem }>} collapsed - An item hid its children. `detail`: `{ item }`.
 */
export class WinNavigationView extends WinElement implements NavigationItemOwner {
  static override styles = [WinElement.styles, flyoutSurfaceStyles, navigationViewStyles];

  /**
   * Manual, so that items can move between the top bar and its overflow menu while their
   * `slot` attributes stay as the page wrote them.
   */
  static override shadowRootOptions: ShadowRootInit = { ...WinElement.shadowRootOptions, slotAssignment: 'manual' };

  static override properties = {
    paneDisplayMode: { type: String, attribute: 'pane-display-mode', reflect: true },
    paneOpen: { attribute: 'pane-closed', converter: inverted, reflect: true },
    paneVisible: { attribute: 'no-pane', converter: inverted, reflect: true },
    paneToggleVisible: { attribute: 'no-pane-toggle', converter: inverted, reflect: true },
    paneTitle: { type: String, attribute: 'pane-title', reflect: true },
    settingsVisible: { attribute: 'no-settings', converter: inverted, reflect: true },
    backButton: { type: String, attribute: 'back-button', reflect: true },
    backEnabled: { type: Boolean, attribute: 'back-enabled', reflect: true },
    header: { type: String, reflect: true },
    alwaysShowHeader: { attribute: 'no-always-show-header', converter: inverted, reflect: true },
    openPaneLength: { type: Number, attribute: 'open-pane-length', reflect: true },
    compactPaneLength: { type: Number, attribute: 'compact-pane-length', reflect: true },
    compactModeThresholdWidth: { type: Number, attribute: 'compact-mode-threshold-width', reflect: true },
    expandedModeThresholdWidth: { type: Number, attribute: 'expanded-mode-threshold-width', reflect: true },
    selectionFollowsFocus: { type: Boolean, attribute: 'selection-follows-focus', reflect: true },
    label: { type: String, reflect: true },
    backLabel: { type: String, attribute: 'back-label' },
    closeLabel: { type: String, attribute: 'close-label' },
    openPaneLabel: { type: String, attribute: 'open-pane-label' },
    closePaneLabel: { type: String, attribute: 'close-pane-label' },
    settingsLabel: { type: String, attribute: 'settings-label' },
    moreLabel: { type: String, attribute: 'more-label' },
    searchLabel: { type: String, attribute: 'search-label' },
    _width: { state: true },
    _closing: { state: true },
    _overflowing: { state: true },
    _moreOpen: { state: true },
  };

  /** `auto` (default) follows the width; `left`, `left-compact`, `left-minimal` and `top` fix the layout. */
  declare paneDisplayMode: NavigationViewPaneDisplayMode;
  /** Whether the pane is open (WinUI's IsPaneOpen). Reflects as the inverted `pane-closed` attribute. */
  declare paneOpen: boolean;
  /** Whether there is a pane at all (WinUI's IsPaneVisible). The `no-pane` attribute hides it. */
  declare paneVisible: boolean;
  /** Whether the menu button shows (WinUI's IsPaneToggleButtonVisible). `no-pane-toggle` hides it. */
  declare paneToggleVisible: boolean;
  /** The app's name, beside the menu button (WinUI's PaneTitle). */
  declare paneTitle: string | undefined;
  /** Whether the settings item shows (WinUI's IsSettingsVisible). `no-settings` hides it. */
  declare settingsVisible: boolean;
  /** `auto` and `visible` show the back button, `collapsed` hides it (WinUI's IsBackButtonVisible). */
  declare backButton: NavigationViewBackButton;
  /** Whether there is a page to go back to (WinUI's IsBackEnabled). */
  declare backEnabled: boolean;
  /** The page's title. For anything richer use the `header` slot. */
  declare header: string | undefined;
  /** Whether the header shows in every layout, or only in minimal, where it names the page. */
  declare alwaysShowHeader: boolean;
  /** Width of the open pane: 320. */
  declare openPaneLength: number;
  /** Width of the strip of icons: 48. */
  declare compactPaneLength: number;
  /** In `auto`, the width from which the strip of icons shows: 641. */
  declare compactModeThresholdWidth: number;
  /** In `auto`, the width from which the pane is open: 1008. */
  declare expandedModeThresholdWidth: number;
  /** Arrow keys select the item they move to (WinUI's SelectionFollowsFocus). */
  declare selectionFollowsFocus: boolean;
  /** Accessible name of the pane's navigation landmark. */
  declare label: string | undefined;
  /** Name and tooltip of the back button. */
  declare backLabel: string;
  /** Name and tooltip of the close button. */
  declare closeLabel: string;
  /** Name and tooltip of the menu button while the pane is closed. */
  declare openPaneLabel: string;
  /** Name and tooltip of the menu button while the pane is open. */
  declare closePaneLabel: string;
  /** The settings item's label. */
  declare settingsLabel: string;
  /** Name and tooltip of the top pane's overflow button. */
  declare moreLabel: string;
  /** Name of the button that stands for the search box in a strip of icons. */
  declare searchLabel: string;
  declare private _width: number;
  declare private _closing: boolean;
  declare private _overflowing: boolean;
  declare private _moreOpen: boolean;

  #mode: Mode | null = null;
  /** The first selection has been taken from the markup, which is no change to report. */
  #started = false;
  /** The pane's state as last rendered: `paneOpen` is what is asked for. */
  #open = false;
  /** Closed by the user or the page while expanded: widening does not open it again. */
  #forceClosed = false;
  #settings: WinNavigationViewItem | null = null;
  #selected: WinNavigationViewItem | null = null;
  #indicatorItem: WinNavigationViewItem | null = null;
  #indicator = new SelectionIndicator();
  #focusItem: WinNavigationViewItem | null = null;
  /** An arrow key is moving the focus. */
  #stepping = false;
  /** Top-level parents that a closed or a top pane collapsed, to open again later. */
  #collapsedByPane = new Set<WinNavigationViewItem>();
  #overflow = new Set<NavigationEntry>();
  #widths = new WeakMap<NavigationEntry, number>();
  #paneAnimations: Animation[] = [];
  #moves = new Map<NavigationEntry, Animation>();
  #before: Before | null = null;
  #settling: Promise<void> | null = null;
  #morePopup: NavigationPopup;
  #children: MutationObserver | null = null;
  #sizes: ResizeObserver | null = null;
  #frame = 0;
  #focusSearch = false;

  constructor() {
    super();
    this.paneDisplayMode = 'auto';
    this.paneOpen = true;
    this.paneVisible = true;
    this.paneToggleVisible = true;
    this.paneTitle = undefined;
    this.settingsVisible = true;
    this.backButton = 'auto';
    this.backEnabled = false;
    this.header = undefined;
    this.alwaysShowHeader = true;
    this.openPaneLength = 320;
    this.compactPaneLength = 48;
    this.compactModeThresholdWidth = 641;
    this.expandedModeThresholdWidth = 1008;
    this.selectionFollowsFocus = false;
    this.label = undefined;
    this.backLabel = 'Back';
    this.closeLabel = 'Close';
    this.openPaneLabel = 'Open Navigation';
    this.closePaneLabel = 'Close Navigation';
    this.settingsLabel = 'Settings';
    this.moreLabel = 'More';
    this.searchLabel = 'Search';
    this._width = 0;
    this._closing = false;
    this._overflowing = false;
    this._moreOpen = false;
    this.#morePopup = new NavigationPopup({
      popup: () => this.renderRoot.querySelector<HTMLElement>('.popup'),
      anchor: () => this.renderRoot.querySelector<HTMLElement>('.more'),
      placement: () => 'bottom-end',
      opener: () => this.renderRoot.querySelector<HTMLElement>('.more'),
      dismiss: () => (this._moreOpen = false),
    });
    this.addEventListener('focusout', this.#onFocusOut);
  }

  /** The layout in effect (WinUI's DisplayMode). It is `minimal` with the pane on top. */
  get displayMode(): NavigationViewDisplayMode {
    const mode = this.hasUpdated ? this.#mode : null;
    const now = mode ?? this.#computeMode();
    return now === 'top' ? 'minimal' : now;
  }

  /** The selected item, or null. The settings item is `settingsItem`. */
  get selectedItem(): WinNavigationViewItem | null {
    return this.#selected;
  }
  set selectedItem(item: WinNavigationViewItem | null) {
    this.#select(item ?? null);
  }

  /** The settings item. It exists, and can be selected, while `settingsVisible`. */
  get settingsItem(): WinNavigationViewItem {
    if (!this.#settings) {
      this.#settings = new WinNavigationViewItem();
      this.#settings.paneIcon = 'settings';
      this.#settings.className = 'settings';
    }
    if (this.#settings.textContent !== this.settingsLabel) this.#settings.textContent = this.settingsLabel;
    return this.#settings;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#children ??= new MutationObserver(() => this.#onChildrenChanged());
    this.#children.observe(this, { childList: true });
    if (typeof ResizeObserver !== 'undefined') {
      this.#sizes ??= new ResizeObserver(this.#onResize);
      this.#sizes.observe(this);
    }
    document.fonts?.addEventListener('loadingdone', this.#onResize);
    if (this.hasUpdated) this.#onChildrenChanged();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#children?.disconnect();
    this.#sizes?.disconnect();
    document.fonts?.removeEventListener('loadingdone', this.#onResize);
    cancelAnimationFrame(this.#frame);
    this.#endPaneAnimation();
    this.#indicator.finish();
    this.#morePopup.hide();
    this._moreOpen = false;
    this._closing = false;
  }

  protected override async getUpdateComplete(): Promise<boolean> {
    let done = await super.getUpdateComplete();
    while (this.#settling) {
      await this.#settling;
      done = await super.getUpdateComplete();
    }
    return done;
  }

  // --- Modes ---------------------------------------------------------------------------

  #computeMode(): Mode {
    switch (this.paneDisplayMode) {
      case 'top':
        return 'top';
      case 'left':
        return 'expanded';
      case 'left-compact':
        return 'compact';
      case 'left-minimal':
        return 'minimal';
      default:
        if (this._width >= this.expandedModeThresholdWidth) return 'expanded';
        return this._width > 0 && this._width < this.compactModeThresholdWidth ? 'minimal' : 'compact';
    }
  }

  /** The pane lies over the content, which a press beside the pane closes. */
  get #overlay(): boolean {
    return this.#open && (this.#mode === 'compact' || this.#mode === 'minimal') && this.paneVisible;
  }

  get #closedCompact(): boolean {
    return !this.#open && (this.#mode === 'compact' || this.#mode === 'expanded');
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!this.hasUpdated) this._width = this.getBoundingClientRect().width;
    const first = this.#mode === null;
    const mode = this.#computeMode();
    const modeChanged = mode !== this.#mode;
    if (modeChanged) {
      if (first) {
        this.#forceClosed = mode === 'expanded' && !this.paneOpen;
        this.paneOpen = mode === 'expanded' && this.paneOpen;
      } else {
        if (changed.has('paneDisplayMode') && this.paneDisplayMode === 'left') this.#forceClosed = false;
        this.#snapshot();
        this.paneOpen = mode === 'expanded' && !this.#forceClosed;
      }
      this.#mode = mode;
      this._closing = false;
      this._moreOpen = false;
    }
    if (mode === 'top') this.paneOpen = false;
    if (this.paneOpen !== this.#open) {
      if (first) this.#open = this.paneOpen;
      else if (this.paneOpen) {
        this.#emit('paneopening');
        if (mode === 'expanded') this.#forceClosed = false;
        this.#toggle(true, modeChanged);
      } else if (!this.#emit('paneclosing', undefined, !modeChanged)) {
        this.paneOpen = true;
      } else {
        if (mode === 'expanded' && !modeChanged) this.#forceClosed = true;
        this.#toggle(false, modeChanged);
      }
    }
    // Not `updateComplete`: the pane's own event follows it, as in WinUI.
    if (modeChanged && !first)
      void super.getUpdateComplete().then(() => this.#emit('displaymodechanged', { displayMode: this.displayMode }));
    for (const name of ['expanded', 'compact', 'minimal', 'top']) this.setState(name, mode === name);
    this.setState('pane-open', this.#open);
  }

  #toggle(open: boolean, modeChanged: boolean): void {
    this.#snapshot();
    this.#endPaneAnimation();
    this.#open = open;
    const overlay = this.#mode === 'compact' || this.#mode === 'minimal';
    const animated = !modeChanged && this.paneVisible && !reducedMotion();
    // An overlay pane keeps its surface until it has slid away.
    this._closing = !open && overlay && animated;
    if (!open) this.#rescueFocus();
    void super.getUpdateComplete().then(() => {
      if (this.#open !== open) return;
      const done = animated && this.isConnected ? this.#animatePane(open) : Promise.resolve();
      void done.then(() => {
        if (this.#open !== open) return;
        this._closing = false;
        this.#endPaneAnimation();
        this.#emit(open ? 'paneopened' : 'paneclosed');
      });
      if (open && this.#focusSearch) (this.#slotted('auto-suggest-box')[0] as HTMLElement | undefined)?.focus();
      this.#focusSearch = false;
    });
  }

  #endPaneAnimation(): void {
    for (const a of this.#paneAnimations) a.cancel();
    this.#paneAnimations = [];
    this.renderRoot?.querySelector('.root')?.removeAttribute('data-sliding');
  }

  #animatePane(open: boolean): Promise<void> {
    const q = (name: string): HTMLElement | null => this.renderRoot.querySelector<HTMLElement>(name);
    const sign = isRtl(this) ? -1 : 1;
    const full = this.openPaneLength;
    const strip = this.#mode === 'minimal' ? 0 : this.compactPaneLength;
    const travel = full - strip;
    const overlay = this.#mode !== 'expanded';
    const timing = overlay ? (open ? OVERLAY_OPEN : OVERLAY_CLOSE) : INLINE;
    const options: KeyframeAnimationOptions = { ...timing, fill: open ? 'none' : 'forwards' };
    const play = (el: HTMLElement | null, frames: Keyframe[]): void => {
      if (typeof el?.animate === 'function') this.#paneAnimations.push(el.animate(open ? frames : [...frames].reverse(), options));
    };
    const away = `translateX(${-sign * travel}px)`;
    // `clip` cuts at the far edge of the pane, `enter` at the edge of the view. The fill's
    // ring is 1px outside it.
    const edges = (left: number, right: number): string => `inset(-1px ${right}px -1px ${left}px)`;
    const clip = (by: number): string => (sign > 0 ? edges(-1, by || -1) : edges(by || -1, -1));
    const enter = (by: number): string => (sign > 0 ? edges(by || -1, -1) : edges(-1, by || -1));
    if (!overlay) {
      // The layout has already changed: the content catches up with it.
      const from = `translateX(${(open ? -1 : 1) * sign * travel}px)`;
      const content = q('.content');
      if (typeof content?.animate === 'function') {
        this.#paneAnimations.push(content.animate([{ transform: from }, { transform: 'none' }], timing));
        q('.root')?.toggleAttribute('data-sliding', true);
      }
      if (open) play(q('.pane'), [{ clipPath: clip(travel) }, { clipPath: clip(0) }]);
    } else {
      const frames: Keyframe[] = strip
        ? [{ clipPath: clip(travel) }, { clipPath: clip(0) }]
        : [
            { transform: away, clipPath: enter(travel) },
            { transform: 'translateX(0)', clipPath: enter(0) },
          ];
      play(q('.fill'), frames);
      if (open || !strip) play(q('.pane'), frames);
      play(q('.shadow'), [
        { transform: away, opacity: 0 },
        { transform: 'translateX(0)', opacity: 1 },
      ]);
    }
    return Promise.allSettled(this.#paneAnimations.map((a) => a.finished)).then(() => undefined);
  }

  /** Focus inside a pane that goes away moves to the button that brings it back. */
  #rescueFocus(): void {
    const pane = this.renderRoot?.querySelector('.pane');
    const path = focusPath();
    if (!pane || this.#mode === 'expanded' || !path.includes(this)) return;
    const inMenu = this.#allItems().some((item) => path.includes(item));
    const compact = this.#mode === 'compact';
    if (compact && inMenu) return;
    if (inMenu || path.includes(pane) || ['auto-suggest-box', 'pane-header', 'pane-footer', 'pane-custom-content'].some((s) => this.#slotted(s).some((el) => path.includes(el)))) {
      this.renderRoot.querySelector<HTMLElement>('.toggle')?.focus({ preventScroll: true });
    }
  }

  // --- Rendering -----------------------------------------------------------------------

  #slotted(name: string): Element[] {
    return [...this.children].filter((el) => el.slot === name);
  }

  override render() {
    const mode = this.#mode ?? 'expanded';
    const open = this.#open;
    const top = mode === 'top';
    const showHeader =
      (!!this.header || this.#slotted('header').length > 0) && (this.alwaysShowHeader || (!top && mode === 'minimal'));
    const classes = ['root', mode, open ? 'open' : 'closed'];
    if (this.#overlay) classes.push('overlay');
    if (!this.paneVisible) classes.push('no-pane');
    const vars = [
      `--_open: ${this.openPaneLength}px`,
      `--_compact: ${this.compactPaneLength}px`,
      `--_win-nav-compact-length: ${this.compactPaneLength}px`,
    ];
    if (mode === 'minimal') {
      // The header lines up with the buttons it stands under: 24 less than their width.
      const buttons = (this.paneToggleVisible ? 40 : 0) + (this.backButton !== 'collapsed' ? 40 : 0);
      vars.push(`--_header-start: ${this.paneVisible ? Math.max(0, buttons - 24) : 56}px`);
    }
    return html`<div class=${classes.join(' ')} style=${vars.join(';')}>
      ${!this.paneVisible ? nothing : top ? this.#renderTop() : this.#renderLeft(mode)}
      <div part="content" class="content" ?inert=${this.#overlay}>
        ${showHeader
          ? html`<div part="header" class="header"><slot name="header"><span class="header-text">${this.header ?? ''}</span></slot></div>`
          : nothing}
        <div part="body" class="body"><slot></slot></div>
      </div>
    </div>`;
  }

  #renderButton(
    part: string,
    classes: string,
    label: string,
    icon: TemplateResult,
    onClick: () => void,
    options: { paneIcon?: PaneIcon; disabled?: boolean; hidden?: boolean; expanded?: boolean; title?: string } = {},
  ): TemplateResult {
    const id = part;
    return html`<button
        part=${part}
        id=${id}
        class="button ${classes}"
        type="button"
        ?disabled=${options.disabled ?? false}
        aria-label=${options.title ? `${options.title}, ${label}` : label}
        aria-expanded=${options.expanded === undefined ? nothing : options.expanded ? 'true' : 'false'}
        aria-controls=${part === 'toggle-button' ? 'pane' : nothing}
        aria-haspopup=${part === 'more-button' ? 'menu' : nothing}
        ?hidden=${options.hidden ?? false}
        data-icon=${options.paneIcon ?? nothing}
        @click=${onClick}
        @pointerdown=${this.#onButtonPress}
        @pointerup=${this.#onButtonRelease}
        @pointerleave=${this.#onButtonRelease}
        @pointercancel=${this.#onButtonRelease}
        @keydown=${this.#onButtonPress}
        @keyup=${this.#onButtonRelease}
        @blur=${this.#onButtonRelease}
      >
        <span class="ring"></span>
        <span class="button-icon" aria-hidden="true">${icon}</span>
        ${options.title ? html`<span class="title">${options.title}</span>` : nothing}
      </button>
      <win-tooltip for=${id}>${label}</win-tooltip>`;
  }

  #renderBack(): TemplateResult {
    return this.#renderButton(
      'back-button',
      'back',
      this.backLabel,
      html`<svg viewBox="-8 -8 16 16" focusable="false">${backIcon}</svg>`,
      () => this.#emit('backrequested'),
      { paneIcon: 'back', disabled: !this.backEnabled },
    );
  }

  #renderLeft(mode: Mode): TemplateResult {
    const minimal = mode === 'minimal';
    const closedCompact = this.#closedCompact;
    const hasBack = this.backButton !== 'collapsed';
    // Back makes way for the open minimal pane, and Close takes its place.
    const back = hasBack && !(minimal && this.#open);
    const close = minimal && this.#open;
    const title = this.paneTitle && !closedCompact && !(minimal && !this.#open && !this._closing) ? this.paneTitle : '';
    const toggleTitle = this.paneToggleVisible && title && this.#open ? title : '';
    const hasHeader = this.#slotted('pane-header').length > 0 && !closedCompact;
    const headTitle = !this.paneToggleVisible && title ? title : '';
    const search = this.#slotted('auto-suggest-box').length > 0;
    return html`<div class="dismiss" @pointerdown=${this.#onDismiss}></div>
      <nav class="nav ${this._closing ? 'closing' : ''}" aria-label=${this.label || nothing} @keydown=${this.#onPaneKeyDown}>
        <div class="shadow"></div>
        <div class="fill"></div>
        <div class="buttons">
          ${back ? this.#renderBack() : nothing}
          ${close
            ? this.#renderButton('close-button', 'back close', this.closeLabel, html`${GLYPH_CLOSE}`, () => (this.paneOpen = false))
            : nothing}
          ${this.paneToggleVisible
            ? this.#renderButton(
                'toggle-button',
                `toggle ${toggleTitle ? 'titled' : ''}`,
                this.#open ? this.closePaneLabel : this.openPaneLabel,
                html`<svg viewBox="-8 -8 16 16" focusable="false">${menuIcon}</svg>`,
                () => (this.paneOpen = !this.paneOpen),
                { paneIcon: 'menu', expanded: this.#open, title: toggleTitle },
              )
            : nothing}
        </div>
        <div part="pane" class="pane" id="pane">
          ${hasBack && !minimal ? html`<div class="back-space"></div>` : nothing}
          ${this.paneToggleVisible || headTitle || hasHeader || (minimal && (hasBack || close))
            ? html`<div
                class="head ${this.paneToggleVisible || minimal ? 'toggle-row' : ''} ${minimal && (hasBack || close) && this.paneToggleVisible ? 'beside' : ''}"
              >
                ${headTitle ? html`<div class="title">${headTitle}</div>` : nothing}
                <div class="pane-header" ?hidden=${closedCompact}><slot name="pane-header"></slot></div>
              </div>`
            : nothing}
          ${search
            ? html`<div class="search ${closedCompact ? 'collapsed' : ''}">
                ${closedCompact
                  ? this.#renderButton('search-button', 'search-button', this.searchLabel, html`${GLYPH_SEARCH}`, this.#onSearch)
                  : html`<slot name="auto-suggest-box"></slot>`}
              </div>`
            : nothing}
          <div class="custom"><slot name="pane-custom-content"></slot></div>
          <div class="lists">
            <div class="list menu">
              <div class="inner"><slot name="menu"></slot></div>
            </div>
            <div class="split" hidden></div>
            <div class="pane-footer"><slot name="pane-footer"></slot></div>
            <div class="list footer">
              <div class="inner"
                ><slot name="footer-menu"></slot>${this.settingsVisible ? this.settingsItem : nothing}</div
              >
            </div>
          </div>
        </div>
      </nav>`;
  }

  #renderTop(): TemplateResult {
    const search = this.#slotted('auto-suggest-box').length > 0;
    return html`<nav part="pane" class="bar" id="pane" aria-label=${this.label || nothing}>
      ${this.backButton !== 'collapsed' ? this.#renderBack() : nothing}
      ${this.paneTitle ? html`<div class="title">${this.paneTitle}</div>` : nothing}
      <div class="pane-header"><slot name="pane-header"></slot></div>
      <div class="bar-menu"><slot name="menu"></slot></div>
      ${this.#renderButton('more-button', 'more', this.moreLabel, html`${GLYPH_MORE}`, () => (this._moreOpen = !this._moreOpen), {
        hidden: !this._overflowing,
        expanded: this._moreOpen,
      })}
      <div class="popup ${this._moreOpen ? 'open' : ''}" popover="manual" role="group" aria-label=${this.moreLabel}>
        <div class="surface"><slot name="menu" data-overflow></slot></div>
      </div>
      <div class="custom"><div class="custom-inner"><slot name="pane-custom-content"></slot></div></div>
      ${search ? html`<div class="search"><slot name="auto-suggest-box"></slot></div>` : nothing}
      <div class="pane-footer"><slot name="pane-footer"></slot></div>
      <div class="bar-footer"
        ><slot name="footer-menu"></slot>${this.settingsVisible ? this.settingsItem : nothing}</div
      >
    </nav>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const selected = this.#settings?.selected ? this.#settings : null;
    if (selected && !this.settingsVisible) this.#select(null);
    this.#sync();
    if (changed.has('_moreOpen')) {
      if (this._moreOpen) this.#morePopup.show();
      else this.#morePopup.hide();
      if (this._moreOpen) this.#focusFirst(this.#visibleItems(this.#menu.filter((e) => this.#overflow.has(e))));
    }
  }

  // --- Entries and slots ------------------------------------------------------------------

  get #menu(): NavigationEntry[] {
    return entriesIn(this, 'menu');
  }

  get #footer(): NavigationEntry[] {
    const footer = entriesIn(this, 'footer-menu');
    return this.settingsVisible && this.paneVisible ? [...footer, this.settingsItem] : footer;
  }

  #onChildrenChanged(): void {
    // `slot` is watched on each child: a subtree observer would report the whole page.
    for (const child of this.children) this.#children?.observe(child, { attributes: true, attributeFilter: ['slot'] });
    this.requestUpdate();
  }

  /** Give every entry its place, and every child its slot. */
  #sync(): void {
    const position: NavigationEntryPosition = this.#mode === 'top' ? 'top' : 'left';
    const menu = this.#menu;
    if (position !== 'top') this.#overflow.clear();
    else for (const entry of this.#overflow) if (!menu.includes(entry)) this.#overflow.delete(entry);

    const inFlyouts = position === 'top' || this.#closedCompact;
    for (const entry of [...menu, ...this.#footer]) {
      const overflow = this.#overflow.has(entry);
      if (isItem(entry)) {
        const before = entry.layout.childrenInFlyout;
        if (inFlyouts && !overflow && entry.expanded && !before) {
          this.#collapsedByPane.add(entry);
          entry.expanded = false;
        } else if (!inFlyouts && this.#collapsedByPane.delete(entry)) {
          entry.expanded = true;
        }
      }
      entry.applyLayout(
        {
          position: overflow ? 'overflow' : position,
          depth: 0,
          closedCompact: this.#closedCompact,
          childrenInFlyout: inFlyouts && !overflow,
        },
        this,
      );
      this.#sizes?.observe(entry);
    }
    // Items in the pane's footer look like the others, and no more: the page handles them.
    for (const entry of entriesIn(this, 'pane-footer')) {
      entry.applyLayout({ position, depth: 0, closedCompact: this.#closedCompact, childrenInFlyout: inFlyouts }, null);
      if (isItem(entry)) entry.tabStop = true;
    }
    this.#assignSlots();
    this.#adoptSelection();
    this.#started = true;
    this.#refreshTabStops();
    this.#settle();
  }

  #assignSlots(): void {
    const buckets = new Map<string, (Element | Text)[]>();
    for (const node of this.childNodes) {
      if (!(node instanceof Element || node instanceof Text)) continue;
      const name = node instanceof Element ? node.slot : '';
      const list = buckets.get(name);
      if (list) list.push(node);
      else buckets.set(name, [node]);
    }
    for (const slot of this.renderRoot.querySelectorAll('slot')) {
      let nodes = buckets.get(slot.name) ?? [];
      if (slot.name === 'menu') {
        const overflow = 'overflow' in slot.dataset;
        nodes = nodes.filter((n) => this.#overflow.has(n as NavigationEntry) === overflow);
      }
      const current = slot.assignedNodes();
      if (current.length !== nodes.length || nodes.some((n, i) => n !== current[i])) slot.assign(...nodes);
    }
  }

  /** Every item, depth first, shown or not. */
  #allItems(entries: NavigationEntry[] = [...this.#menu, ...this.#footer]): WinNavigationViewItem[] {
    return entries.flatMap((e) => (isItem(e) ? [e, ...this.#allItems(e.entries)] : []));
  }

  /** The items that show in a list, without the ones in flyouts of their own. */
  #visibleItems(entries: NavigationEntry[]): WinNavigationViewItem[] {
    return entries.flatMap((e) => {
      if (!isItem(e)) return [];
      return e.childrenVisible && !e.layout.childrenInFlyout ? [e, ...this.#visibleItems(e.entries)] : [e];
    });
  }

  /** The item's parents, outermost first, ending with the item. */
  #pathTo(item: WinNavigationViewItem): WinNavigationViewItem[] {
    const path = [item];
    for (let el = item.parentElement; el && el !== this; el = el.parentElement) if (isItem(el)) path.unshift(el);
    return path;
  }

  #owns(item: WinNavigationViewItem): boolean {
    if (item === this.#settings) return this.settingsVisible;
    const root = this.#pathTo(item)[0];
    return root.parentElement === this && (root.slot === 'menu' || root.slot === 'footer-menu');
  }

  // --- Selection ----------------------------------------------------------------------------

  /** The page may mark an item `selected`, or remove the one that was. */
  #adoptSelection(): void {
    if (this.#selected && !this.#owns(this.#selected)) {
      const gone = this.#selected;
      gone.selected = false;
      this.#select(null, gone);
    }
    if (this.#selected) return;
    const marked = this.#allItems().find((item) => item.selected);
    if (marked) this.#select(marked);
  }

  /** From the right for an item in the overflow menu, and for one after the item before it. */
  #transition(
    item: WinNavigationViewItem | null,
    previous: WinNavigationViewItem | null,
  ): NavigationViewSelectionChangedDetail['transition'] {
    if (this.#mode !== 'top' || !item || !previous || item === this.#settings || previous === this.#settings) return 'entrance';
    if (this.#overflow.has(this.#pathTo(item)[0])) return 'from-right';
    const place = item.compareDocumentPosition(previous);
    return place & Node.DOCUMENT_POSITION_PRECEDING ? 'from-right' : place & Node.DOCUMENT_POSITION_FOLLOWING ? 'from-left' : 'entrance';
  }

  #report(
    item: WinNavigationViewItem | null,
    previous: WinNavigationViewItem | null,
    transition: NavigationViewSelectionChangedDetail['transition'] = 'entrance',
  ): void {
    if (this.#started) this.#emit('selectionchanged', { item, previous, isSettings: item !== null && item === this.#settings, transition });
  }

  #select(item: WinNavigationViewItem | null, previous = this.#selected): void {
    if (item === this.#selected) return;
    if (item && this.hasUpdated && !this.#owns(item)) return;
    // Before the item leaves the overflow menu.
    const transition = this.#transition(item, previous);
    this.#snapshot();
    this.#selected = item;
    if (previous) previous.selected = false;
    if (item) item.selected = true;
    for (const other of this.#allItems()) if (other !== item && other.selected) other.selected = false;
    if (!this.hasUpdated) return;
    this.#refreshTabStops();
    this.#settle();
    this.#report(item, previous, transition);
  }

  /** The item that shows the indicator: the selected one, or the parent that hides it. */
  #indicatorTarget(): WinNavigationViewItem | null {
    if (!this.#selected || !this.#owns(this.#selected)) return null;
    const path = this.#pathTo(this.#selected);
    let target = path[0];
    for (let i = 1; i < path.length && path[i - 1].childrenVisible; i++) target = path[i];
    return target;
  }

  #updateIndicator(before: Before | null): void {
    const target = this.#indicatorTarget();
    const old = this.#indicatorItem;
    if (target !== old) {
      this.#indicatorItem = target;
      if (old) old.indicator = false;
    }
    if (!target) return;
    target.indicator = true;
    const element = target.indicatorElement;
    const from = old?.indicatorElement;
    if (target === old || !element || !from || !before?.indicator) return;
    this.#indicator.move(
      { element: from, rect: before.indicator, horizontal: old.layout.position === 'top' },
      { element, rect: element.getBoundingClientRect(), horizontal: target.layout.position === 'top' },
    );
  }

  // --- For the items ---------------------------------------------------------------------------

  /** @internal */
  invokeItem(item: WinNavigationViewItem): void {
    this.#emit('iteminvoked', { item, isSettings: item === this.#settings });
    if (item.selectsOnInvoked) this.#select(item);
    if (item.isParent) {
      item.expanded = !item.expanded;
      return;
    }
    if (this.#overlay) this.paneOpen = false;
    const inMenu = this.#morePopup.shown;
    this.#closeFlyouts();
    // Selecting brings an item out of the overflow menu and into the bar: go with it.
    if (inMenu) void this.updateComplete.then(() => !this.#overflow.has(this.#pathTo(item)[0]) && item.focus({ preventScroll: true }));
  }

  #closeFlyouts(): void {
    for (const item of this.#allItems()) if (item.layout.childrenInFlyout && item.expanded) item.expanded = false;
    this._moreOpen = false;
  }

  /** @internal */
  itemSelectedChanged(item: WinNavigationViewItem): void {
    if (item.selected) this.#select(item);
    else if (item === this.#selected) this.#select(null);
  }

  /** @internal */
  itemExpanding(item: WinNavigationViewItem): void {
    this.#snapshot();
    if (item.expanded) {
      this.#emit('expanding', { item });
      // One flyout at a time, as light dismiss has it.
      if (item.layout.childrenInFlyout)
        for (const other of this.#allItems()) if (other !== item && other.layout.childrenInFlyout && other.expanded) other.expanded = false;
      return;
    }
    if (item.layout.childrenInFlyout) return;
    const path = focusPath();
    if (this.#allItems(item.entries).some((child) => path.includes(child))) item.focus({ preventScroll: true });
  }

  /** @internal */
  itemExpanded(item: WinNavigationViewItem): void {
    this.#refreshTabStops();
    this.#settle();
    if (!item.expanded) this.#emit('collapsed', { item });
    else if (item.layout.childrenInFlyout) this.#focusFirst(this.#visibleItems(item.entries));
  }

  /** @internal */
  itemContentChanged(item: WinNavigationViewItem): void {
    this.#widths.delete(item);
    this.#sync();
  }

  /** @internal */
  itemFocused(item: WinNavigationViewItem): void {
    this.#focusItem = item;
    this.#refreshTabStops();
    if (this.#stepping && this.selectionFollowsFocus && item.selectsOnInvoked && !item.selected && item.layout.position !== 'overflow')
      this.invokeItem(item);
  }

  /** @internal */
  itemKeyDown(item: WinNavigationViewItem, e: KeyboardEvent): void {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const horizontal = item.layout.position === 'top';
    const [next, previous] = !horizontal ? ['ArrowDown', 'ArrowUp'] : isRtl(this) ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
    if (![next, previous, 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const list = this.#listOf(item).filter((i) => !i.disabled);
    const group = this.#groups().find((g) => g.includes(item))?.filter((i) => !i.disabled) ?? list;
    const at = list.indexOf(item);
    const to =
      e.key === 'Home' ? group[0] : e.key === 'End' ? group[group.length - 1] : list[at + (e.key === next ? 1 : -1)];
    if (!to) return;
    this.#stepping = true;
    to.focus();
    this.#stepping = false;
  }

  // --- Focus -------------------------------------------------------------------------------------

  /** The runs of items with a tab stop each: the menu, the footer, and every open flyout. */
  #groups(): WinNavigationViewItem[][] {
    const menu = this.#menu;
    const bar = menu.filter((e) => !this.#overflow.has(e));
    const groups = [this.#visibleItems(bar), this.#visibleItems(menu.filter((e) => this.#overflow.has(e))), this.#visibleItems(this.#footer)];
    for (const item of this.#allItems()) if (item.layout.childrenInFlyout && item.childrenVisible) groups.push(this.#visibleItems(item.entries));
    return groups.filter((g) => g.length > 0);
  }

  /** What the arrow keys walk through: the pane's two lists are one to them. */
  #listOf(item: WinNavigationViewItem): WinNavigationViewItem[] {
    const pane = [...this.#visibleItems(this.#menu.filter((e) => !this.#overflow.has(e))), ...this.#visibleItems(this.#footer)];
    return pane.includes(item) ? pane : (this.#groups().find((g) => g.includes(item)) ?? [item]);
  }

  #refreshTabStops(): void {
    const target = this.#indicatorTarget();
    const stops = new Set<WinNavigationViewItem>();
    for (const group of this.#groups()) {
      const usable = group.filter((i) => !i.disabled);
      const stop = usable.find((i) => i === this.#focusItem) ?? usable.find((i) => i === target) ?? usable[0];
      if (stop) stops.add(stop);
    }
    for (const item of this.#allItems()) item.tabStop = stops.has(item);
  }

  #focusFirst(items: WinNavigationViewItem[]): void {
    const usable = items.filter((i) => !i.disabled);
    (usable.find((i) => i === this.#selected) ?? usable[0])?.focus({ preventScroll: true });
  }

  #onFocusOut = (e: FocusEvent): void => {
    if (!this.#focusItem || isItem(e.relatedTarget)) return;
    this.#focusItem = null;
    this.#refreshTabStops();
  };

  // --- After the entries have rendered ---------------------------------------------------------------

  #snapshot(): void {
    if (this.#before || !this.hasUpdated) return;
    const entries = new Map<NavigationEntry, DOMRect>();
    const visit = (list: NavigationEntry[]): void => {
      for (const entry of list) {
        entries.set(entry, entry.getBoundingClientRect());
        if (isItem(entry) && entry.childrenVisible && !entry.layout.childrenInFlyout) visit(entry.entries);
      }
    };
    if (this.#mode !== 'top') visit([...this.#menu, ...this.#footer]);
    const indicator = this.#indicatorItem?.indicatorElement?.getBoundingClientRect() ?? null;
    this.#before = { entries, indicator };
  }

  /** Once every entry has rendered, and before the browser paints: measure, place, animate. */
  #settle(): void {
    if (this.#settling) return;
    this.#settling = (async () => {
      const rendered = (): Promise<unknown> =>
        Promise.all([...this.#menu, ...this.#footer, ...this.#allItems()].map((e) => e.updateComplete));
      await super.getUpdateComplete();
      await rendered();
      if (this.isConnected) {
        for (const entry of [...this.#menu, ...this.#footer, ...entriesIn(this, 'pane-footer')]) if (isItem(entry)) entry.roundWidth();
        if (this.#mode === 'top') await this.#fitBar(rendered);
        else this.#splitLists();
        const before = this.#before;
        this.#before = null;
        this.#playMoves(before);
        this.#updateIndicator(before);
        await rendered();
      }
      this.#before = null;
      this.#settling = null;
    })();
  }

  #onResize = (): void => {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => {
      if (!this.isConnected) return;
      this._width = this.getBoundingClientRect().width;
      for (const entry of this.#menu) if (!this.#overflow.has(entry)) this.#widths.delete(entry);
      this.#settle();
    });
  };

  /**
   * Items and headers slide to their new place for 200ms when something above them opens,
   * closes or appears (the repeaters' ElementAnimator).
   */
  #playMoves(before: Before | null): void {
    if (!before || reducedMotion()) return;
    const visit = (list: NavigationEntry[], parent: number): void => {
      const deltas = list.map((entry) => {
        this.#moves.get(entry)?.cancel();
        const old = before.entries.get(entry);
        const now = entry.getBoundingClientRect();
        return old && old.height > 0 && now.height > 0 ? old.top - now.top : parent;
      });
      list.forEach((entry, i) => {
        const by = deltas[i] - parent;
        if (Math.abs(by) > 0.5 && typeof entry.animate === 'function') {
          this.#moves.set(entry, entry.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], INLINE));
        }
        if (isItem(entry) && entry.childrenVisible && !entry.layout.childrenInFlyout) visit(entry.entries, deltas[i]);
      });
    };
    visit(this.#menu, 0);
  }

  /**
   * NavigationView::UpdatePaneLayout. When the two lists do not fit, a separator shows and
   * each may keep half of the room: the one that needs less leaves the rest to the other.
   */
  #splitLists(): void {
    const q = (name: string): HTMLElement | null => this.renderRoot.querySelector<HTMLElement>(`.lists ${name}`);
    const lists = this.renderRoot.querySelector<HTMLElement>('.lists');
    const [menu, footer, split, paneFooter] = [q('.menu'), q('.footer'), q('.split'), q('.pane-footer')];
    if (!lists || !menu || !footer || !split || !paneFooter) return;
    const wanted = (list: HTMLElement): number => (list.firstElementChild as HTMLElement).offsetHeight;
    const room = lists.clientHeight - paneFooter.offsetHeight - 4;
    const [m, f] = [wanted(menu), wanted(footer)];
    let limits: [number | null, number | null] = [null, null];
    if (f > 0 && m + f > room) {
      const left = Math.max(0, room - SPLIT_HEIGHT);
      if (m <= left / 2) limits = [null, left - m];
      else if (f <= left / 2) limits = [left - f, null];
      else limits = [left / 2, left / 2];
    }
    split.hidden = limits[0] === null && limits[1] === null;
    [menu, footer].forEach((list, i) => (list.style.maxHeight = limits[i] === null ? '' : `${limits[i]}px`));
  }

  /**
   * TopNavigationViewDataProvider: the bar keeps the items that fit, in order, and always
   * the selected one and at least one; the others go into the More button's menu.
   */
  async #fitBar(rendered: () => Promise<unknown>): Promise<void> {
    const bar = this.renderRoot.querySelector<HTMLElement>('.bar');
    const menu = this.#menu;
    if (!bar || !bar.clientWidth) return;
    // An item is as wide as it is in the bar: one that changed in the menu goes back first.
    const unknown = menu.filter((e) => this.#overflow.has(e) && !this.#widths.has(e));
    if (unknown.length) {
      for (const entry of unknown) this.#overflow.delete(entry);
      this.#place();
      await rendered();
    }
    for (const entry of menu) if (!this.#overflow.has(entry)) this.#widths.set(entry, entry.getBoundingClientRect().width + marginsOf(entry));
    const width = (entry: NavigationEntry): number => this.#widths.get(entry) ?? 0;

    let room = bar.clientWidth;
    for (const el of bar.children) {
      if (el.matches('.bar-menu, .more, .popup, win-tooltip')) continue;
      room -= el.matches('.custom') ? Math.max(48, outerWidth(el.firstElementChild as Element)) : outerWidth(el);
    }
    const keep = new Set<NavigationEntry>(menu);
    let total = menu.reduce((sum, e) => sum + width(e), 0);
    if (total > room + 0.5) {
      room -= MORE_WIDTH;
      const selected = this.#selected && this.#pathTo(this.#selected)[0];
      for (let i = menu.length - 1; i >= 0 && total > room + 0.5; i--) {
        if (menu[i] === selected || keep.size === 1) continue;
        keep.delete(menu[i]);
        total -= width(menu[i]);
      }
    }
    const overflow = menu.filter((e) => !keep.has(e));
    const same = overflow.length === this.#overflow.size && overflow.every((e) => this.#overflow.has(e));
    if (!same) {
      this.#overflow = new Set(overflow);
      this.#place();
      await rendered();
    }
    if (this._overflowing !== overflow.length > 0) {
      this._overflowing = overflow.length > 0;
      if (!this._overflowing) this._moreOpen = false;
      await super.getUpdateComplete();
    }
  }

  /** The bar's entries moved to or from the overflow menu. */
  #place(): void {
    for (const entry of this.#menu) {
      const overflow = this.#overflow.has(entry);
      if (isItem(entry) && !overflow && entry.layout.position === 'overflow') entry.expanded = false;
      entry.applyLayout({ position: overflow ? 'overflow' : 'top', depth: 0, closedCompact: false, childrenInFlyout: !overflow }, this);
    }
    this.#assignSlots();
    this.#refreshTabStops();
  }

  // --- Input ------------------------------------------------------------------------------------------

  #onDismiss = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    // The press belongs to the layer: it must not move the focus to the page.
    e.preventDefault();
    this.paneOpen = false;
  };

  #onPaneKeyDown = (e: KeyboardEvent): void => {
    if (!this.#overlay || e.defaultPrevented) return;
    const back = e.key === 'ArrowLeft' && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;
    if (e.key !== 'Escape' && !back) return;
    e.preventDefault();
    e.stopPropagation();
    this.paneOpen = false;
  };

  #onSearch = (): void => {
    this.#focusSearch = true;
    this.paneOpen = true;
  };

  #onButtonPress = (e: PointerEvent | KeyboardEvent): void => {
    const button = e.currentTarget as HTMLButtonElement;
    if (button.disabled) return;
    if (e instanceof KeyboardEvent ? e.repeat || (e.key !== 'Enter' && e.key !== ' ') : e.button !== 0) return;
    if (button.dataset.icon) animatePaneIcon(button, button.dataset.icon as PaneIcon, true);
  };

  #onButtonRelease = (e: Event): void => {
    const button = e.currentTarget as HTMLButtonElement;
    if (button.dataset.icon) animatePaneIcon(button, button.dataset.icon as PaneIcon, false);
  };

  #emit(name: string, detail?: object, cancelable = false): boolean {
    return this.dispatchEvent(new CustomEvent(name, { detail, cancelable }));
  }
}

const marginsOf = (el: Element): number => {
  const style = getComputedStyle(el);
  return parseFloat(style.marginLeft) + parseFloat(style.marginRight);
};

declare global {
  interface HTMLElementTagNameMap {
    'win-navigation-view': WinNavigationView;
  }
}
