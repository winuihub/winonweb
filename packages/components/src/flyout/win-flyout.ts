import { html, nothing } from 'lit';
import { focusPath, WinFlyoutBase, type InputKind } from '../base/flyout-base.js';
import { roundUpWidths } from '../base/layout-round.js';
import { tabStops } from '../base/tab-stops.js';
import { WinElement } from '../base/win-element.js';
import { flyoutStyles } from './flyout.styles.js';

export type { FlyoutPlacement, FlyoutShowOptions } from '../base/flyout-base.js';

/**
 * A WinUI Flyout: light-dismiss UI for information, or for collecting input or a
 * confirmation.
 *
 * @summary A light-dismiss surface beside the element that opened it. Clicking
 * elsewhere or Escape closes it and returns focus. Exposed as a dialog.
 *
 * Open it from an element with `anchor="id"` (a click, or the context menu with
 * `trigger="contextmenu"`), or from script with `showAt()`. It opens above its anchor
 * (`top`, WinUI's default) unless `placement` says otherwise. On opening, focus moves to
 * its first Tab stop (or the surface), and Tab cycles inside it, as in a WinUI popup.
 * It also works in the `flyout` slot of a drop-down or split button.
 *
 * @slot - The content.
 *
 * @csspart surface - The surface (WinUI FlyoutPresenter); restyle its padding or size here.
 *
 * @fires open - The flyout opened (WinUI Opened).
 * @fires close - The flyout closed (WinUI Closed).
 */
export class WinFlyout extends WinFlyoutBase {
  static override styles = [WinElement.styles, flyoutStyles];

  readonly popupKind = 'dialog';

  override render() {
    return html`<div
      class="popup ${this.open ? 'open' : ''}"
      role="dialog"
      tabindex="-1"
      aria-label=${this.surfaceLabel ?? nothing}
      popover="manual"
    >
      <div part="surface" class="surface"><slot></slot></div>
    </div>`;
  }

  // WinUI rounds the content's desired width up to whole pixels (layout rounding): a
  // 331.5px line of text makes a 366px flyout, not 365.5.
  protected override willShow(_input: InputKind): void {
    roundUpWidths([this.popup]);
  }

  protected didShow(_input: InputKind): void {
    const first = tabStops(this)[0];
    (first ?? this.popup)?.focus({ preventScroll: true });
  }

  protected onKeyDown(e: KeyboardEvent): void {
    if (e.defaultPrevented) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.hide();
    } else if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const stops = tabStops(this);
      // The innermost stop holding focus.
      const path = focusPath();
      const at = stops.indexOf(path.find((n) => stops.includes(n as HTMLElement)) as HTMLElement);
      const wrapTo = e.shiftKey ? (at <= 0 ? stops.at(-1) : null) : at === -1 || at === stops.length - 1 ? stops[0] : null;
      if (stops.length === 0) e.preventDefault();
      else if (wrapTo) {
        e.preventDefault();
        wrapTo.focus();
      }
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-flyout': WinFlyout;
  }
}
