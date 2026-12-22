import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { WinButtonBase } from './button-base.js';

/**
 * A button that becomes a link with `href`: it navigates, and is exposed as a link.
 * Put `this.renderLink()` in the template and hide `.link` in the styles.
 */
export class WinLinkButtonBase extends WinButtonBase {
  static override properties = {
    href: { type: String, reflect: true },
    target: { type: String, reflect: true },
    rel: { type: String, reflect: true },
    download: { type: String, reflect: true },
  };

  /** The URL to navigate to (WinUI NavigateUri). Without it the control is a plain button. */
  declare href: string | undefined;
  /** Where to open `href`, as on `<a>`: `_self` (default), `_blank`, a frame name. */
  declare target: string | undefined;
  /** Link relationship, as on `<a>` (e.g. `noopener noreferrer`). */
  declare rel: string | undefined;
  /** Download `href` instead of navigating, as on `<a download>`. */
  declare download: string | undefined;

  constructor() {
    super();
    this.internals.role = 'button';
  }

  protected renderLink(): TemplateResult | typeof nothing {
    return this.href
      ? html`<a
          class="link"
          href=${this.href}
          target=${this.target ?? nothing}
          rel=${this.rel ?? nothing}
          download=${this.download ?? nothing}
          tabindex="-1"
          aria-hidden="true"
          @click=${this.#stopLinkClick}
        ></a>`
      : nothing;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('href')) this.internals.role = this.href ? 'link' : 'button';
  }

  /**
   * Navigation is the link's default action: it waits for the click to finish
   * propagating, so `preventDefault()` anywhere cancels it. It goes through a hidden
   * `<a>` so the platform applies target, rel, download, referrer policy and popup rules
   * exactly as for a link (the click's user activation outlives the wait).
   * Ctrl/Cmd/Shift-click opens a new browsing context, as a link would.
   */
  protected override activate(e: MouseEvent): void {
    if (!this.href) return;
    const newContext = e.ctrlKey || e.metaKey || e.shiftKey;
    this.afterClick(e, () => this.#follow(newContext));
  }

  #follow(newContext: boolean): void {
    const link = this.renderRoot.querySelector<HTMLAnchorElement>('a.link');
    if (!this.href || !link) return;
    if (newContext) link.target = '_blank';
    try {
      link.click();
    } finally {
      if (newContext) {
        if (this.target) link.target = this.target;
        else link.removeAttribute('target');
      }
    }
  }

  // The inner link's synthetic click is composed; keep it from re-entering the host.
  #stopLinkClick = (e: Event): void => {
    e.stopPropagation();
  };
}
