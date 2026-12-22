import { html } from 'lit';
import { ceilToDevicePixel } from '../base/layout-round.js';
import { WinLinkButtonBase } from '../base/link-button-base.js';
import { WinElement } from '../base/win-element.js';
import { breadcrumbBarItemStyles, breadcrumbButtonStyles } from './breadcrumb-bar.styles.js';

/** What the bar tells its items. */
export interface BreadcrumbPlace {
  /** It is the place people are at. */
  last: boolean;
  /** It is in the menu of the "..." button. */
  overflowed: boolean;
  /** The whole bar is disabled. */
  disabled: boolean;
}

/**
 * A step of the path in a `win-breadcrumb-bar` (WinUI's BreadcrumbBarItem).
 *
 * @summary A place on the way to the current one, such as a folder or a page. Choosing it goes back there. With `href` it is a link.
 *
 * Its font is the bar's.
 *
 * @slot - The text. It can have an icon beside it; the menu of hidden items shows only the text.
 *
 * @csspart button - What can be pressed: the content with its padding.
 * @csspart label - The content.
 * @csspart chevron - The chevron after it, which the last item does not have.
 *
 * @cssstate last - The last item: the place people are at.
 * @cssstate overflowed - Not shown, because there is no room for it. It is in the menu.
 * @cssstate disabled - It, or the bar, is disabled.
 * @cssstate pressed - Held down with Space or Enter.
 *
 * @fires click - On every activation, before navigation. Call `preventDefault()` to stop the navigation.
 */
export class WinBreadcrumbBarItem extends WinLinkButtonBase {
  static override styles = [WinElement.styles, breadcrumbButtonStyles, breadcrumbBarItemStyles];

  static override properties = {
    ...WinLinkButtonBase.properties,
    value: { type: String, reflect: true },
  };

  /** A value of your own, to tell the items apart. */
  declare value: string | undefined;

  #place: BreadcrumbPlace = { last: false, overflowed: false, disabled: false };
  #tabStop = false;

  /** Whether it, or the bar, is disabled. */
  override get isDisabled(): boolean {
    // The base class asks while it is being constructed.
    return super.isDisabled || (#place in this && this.#place.disabled);
  }

  /** Its text, for the menu: the `aria-label`, or else the content. */
  get label(): string {
    return this.getAttribute('aria-label') ?? (this.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  /** @internal */
  place(place: BreadcrumbPlace): void {
    const before = this.#place;
    this.#place = place;
    this.setState('last', place.last);
    this.setState('overflowed', place.overflowed);
    this.internals.ariaCurrent = place.last ? 'page' : null;
    if (place.disabled !== before.disabled) {
      this.syncFocusability();
      this.requestUpdate();
    }
  }

  /** @internal Whether Tab stops here. */
  set stop(on: boolean) {
    this.#tabStop = on;
    this.syncFocusability();
  }

  /** @internal What to watch for a change of size: the text, as wide as it wants to be. */
  get content(): HTMLElement {
    return this.renderRoot.querySelector<HTMLElement>('.text')!;
  }

  /** @internal Its width. WinUI rounds the size of a text up to whole device pixels. */
  measure(): number {
    const label = this.content.parentElement!;
    const { width, height } = this.content.getBoundingClientRect();
    label.style.width = `${ceilToDevicePixel(width)}px`;
    label.style.height = `${ceilToDevicePixel(height)}px`;
    return this.getBoundingClientRect().width;
  }

  override render() {
    return html`<div part="button" class="button"
        ><span class="focus-ring"></span><span part="label" class="label"
          ><span class="text"><slot></slot></span></span></div
      ><span part="chevron" class="chevron" aria-hidden="true"></span>${this.renderLink()}`;
  }

  protected override syncFocusability(): void {
    super.syncFocusability();
    this.setState('disabled', this.isDisabled);
    if (!this.isDisabled && #tabStop in this) this.setAttribute('tabindex', this.#tabStop ? '0' : '-1');
  }

  /** People are already at the last item: a press on it does nothing, as in WinUI. */
  protected override activate(e: MouseEvent): void {
    if (this.#place.last && e.detail > 0) return;
    super.activate(e);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-breadcrumb-bar-item': WinBreadcrumbBarItem;
  }
}
