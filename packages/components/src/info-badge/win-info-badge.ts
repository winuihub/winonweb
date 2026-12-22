import { html, nothing, type PropertyDeclarations, type TemplateResult } from 'lit';
import { LayoutRounding } from '../base/layout-rounding.js';
import { roundUpWidths } from '../base/layout-round.js';
import { WinElement } from '../base/win-element.js';
import { infoBadgeStyles } from './info-badge.styles.js';

export type InfoBadgeSeverity = 'attention' | 'informational' | 'success' | 'caution' | 'critical';

/** The glyphs of WinUI's {Severity}IconInfoBadgeStyle, as numbers so that the source stays ASCII. */
const SEVERITY_ICON: Record<InfoBadgeSeverity, number> = {
  attention: 0xea38,
  informational: 0xf13f,
  success: 0xe8fb,
  caution: 0xe8c9,
  critical: 0xe711,
};

const count = {
  fromAttribute: (v: string | null) => (v === null || v.trim() === '' || Number.isNaN(Number(v)) ? undefined : Number(v)),
  toAttribute: (v: number | undefined) => (v === undefined ? null : String(v)),
};

/**
 * A WinUI InfoBadge: a small mark that says that there is something new or something to do.
 *
 * @summary Marks something as new or in need of attention, with a dot, a number or an icon. Matches WinUI's InfoBadge.
 *
 * ```html
 * <win-info-badge></win-info-badge>
 * <win-info-badge value="5"></win-info-badge>
 * <win-info-badge severity="critical" severity-icon aria-label="Failed"></win-info-badge>
 * ```
 *
 * With a `value` it is a number, else with an icon it is that icon, else a dot.
 *
 * It is a mark and not a message: it takes no focus and announces nothing by itself. Screen
 * readers read a number as part of the element it is in. Give a dot or an icon an `aria-label`
 * if what it says is not said elsewhere, and a number one if it needs its unit ("5 unread").
 *
 * In a navigation view's item use the slot `info-badge`. Elsewhere place it yourself, for example
 * in the corner of a button.
 *
 * @slot icon - An icon of your own, 8 by 8, such as an SVG (WinUI's IconSource).
 *
 * @csspart badge - The dot or the filled shape.
 * @csspart value - The number.
 * @csspart icon - The icon.
 */
export class WinInfoBadge extends WinElement {
  static override styles = [WinElement.styles, infoBadgeStyles];

  static override properties: PropertyDeclarations = {
    value: { type: Number, converter: count, reflect: true },
    icon: { type: String, reflect: true },
    severity: { type: String, reflect: true },
    severityIcon: { type: Boolean, attribute: 'severity-icon', reflect: true },
  };

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'aria-label'];
  }

  /** The number to show. Without one, or below 0 as in WinUI, there is none. */
  declare value: number | undefined;
  /** A glyph of the icon font, for example `\uE895`. For anything else use the `icon` slot. */
  declare icon: string | undefined;
  /** `attention`, `informational`, `success`, `caution` or `critical`: the color. Without one it is the accent color. */
  declare severity: InfoBadgeSeverity | undefined;
  /** Show the icon that WinUI has for the severity (its AttentionIconInfoBadgeStyle and so on). */
  declare severityIcon: boolean;

  #rounding = new LayoutRounding(this, '.badge', () => roundUpWidths([this.renderRoot.querySelector<HTMLElement>('.badge')]));

  constructor() {
    super();
    this.value = undefined;
    this.icon = undefined;
    this.severity = undefined;
    this.severityIcon = false;
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null): void {
    super.attributeChangedCallback(name, old, value);
    // A name needs a role to be allowed, and an image's hides what is in it.
    if (name === 'aria-label') this.internals.role = value ? 'img' : null;
  }

  get #glyph(): string | undefined {
    if (this.icon) return this.icon;
    const code = this.severityIcon && this.severity ? SEVERITY_ICON[this.severity] : undefined;
    return code ? String.fromCharCode(code) : undefined;
  }

  protected override render(): TemplateResult {
    const value = this.value;
    const hasValue = typeof value === 'number' && value >= 0;
    const icon = this.#glyph;
    const hasIcon = !hasValue && (!!icon || [...this.children].some((el) => el.slot === 'icon'));
    return html`<span part="badge" class="badge ${hasValue ? 'value' : hasIcon ? 'icon' : ''}"
      >${hasValue ? html`<span part="value" class="text">${Math.trunc(value)}</span>` : nothing}<span
        part="icon"
        class="glyph"
        aria-hidden="true"
        ?hidden=${!hasIcon}
        ><slot name="icon" @slotchange=${() => this.requestUpdate()}>${icon ?? ''}</slot></span
      ></span
    >`;
  }

  protected override updated(): void {
    // Not the width of the last value until the rounding has run.
    this.renderRoot.querySelector<HTMLElement>('.badge')!.style.minWidth = '';
    this.#rounding.queue();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'win-info-badge': WinInfoBadge;
  }
}
