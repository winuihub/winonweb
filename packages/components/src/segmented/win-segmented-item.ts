import { html } from 'lit';
import { ceilToDevicePixel } from '../base/layout-round.js';
import { SelectorItemBase, selectorItemStyles } from '../base/selector-item-base.js';
import { leadingBearing } from '../base/side-bearing.js';
import { segmentedItemStyles } from './segmented.styles.js';

export type SegmentedAppearance = 'standard' | 'pivot' | 'button';

/**
 * An item of a `win-segmented`.
 *
 * @summary One of the options of a segmented control, with a label, an icon or both. Matches the Windows Community Toolkit's SegmentedItem.
 *
 * An item with only an icon needs a name: give it an `aria-label`, and a tooltip for those who
 * do not know the icon.
 *
 * @slot - The label (the toolkit's Content).
 * @slot icon - A 16px icon, when a glyph from the `icon` attribute will not do (the toolkit's Icon).
 *
 * @csspart content - The item's surface, with the icon and the label.
 * @csspart icon - The icon's box.
 * @csspart label - The label.
 * @csspart pill - The line under the selected item. The button appearance has none.
 */
export class WinSegmentedItem extends SelectorItemBase {
  static override styles = [SelectorItemBase.styles, selectorItemStyles, segmentedItemStyles];

  static override properties = {
    _appearance: { state: true },
  };

  declare private _appearance: SegmentedAppearance;

  constructor() {
    super();
    this._appearance = 'standard';
    this.internals.role = 'option';
  }

  /** From the segmented control. @internal */
  look(appearance: SegmentedAppearance): void {
    this._appearance = appearance;
  }

  protected override get roundsWith(): string {
    return '.root, .text';
  }

  protected override round(): void {
    super.round();
    const root = this.renderRoot.querySelector<HTMLElement>('.root')!;
    const icon = root.querySelector<HTMLElement>('.icon')!;
    const text = root.querySelector<HTMLElement>('.text')!;
    const style = getComputedStyle(root);
    // OpticalMarginAlignment TrimSideBearings: the ink of the label starts where its box does.
    const label = [...this.childNodes]
      .filter((n) => n.nodeType === Node.TEXT_NODE || (n instanceof Element && !n.slot))
      .map((n) => n.textContent)
      .join('');
    root.style.setProperty('--_bearing', `${leadingBearing(label, text)}px`);
    // What is in the middle starts on a whole device pixel, or the lines of an icon blur.
    const width = (el: Element) => el.getBoundingClientRect().width;
    const around = [style.borderLeftWidth, style.borderRightWidth, style.paddingLeft, style.paddingRight];
    const gap = this.hasIcon && this.hasText ? parseFloat(style.columnGap) || 0 : 0;
    const room = width(root) - around.reduce((sum, v) => sum + parseFloat(v), 0) - width(icon) - gap - width(text);
    root.style.setProperty('--_snap', `${room > 0 ? ceilToDevicePixel(room / 2) - room / 2 : 0}px`);
  }

  override render() {
    const look = this._appearance;
    const columns = this.hasIcon && this.hasText ? 'both' : '';
    return html`<div part="content" class="root ${look} ${this.isDisabled ? 'disabled' : 'enabled'} ${columns}">
        ${look === 'standard' ? html`<span class="hover"></span>` : null}${this.renderIcon()}${this.renderText()}${look ===
        'button'
          ? null
          : html`<span part="pill" class="pill"></span>`}
      </div>
      <span class="focus-ring"></span>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-segmented-item': WinSegmentedItem;
  }
}
