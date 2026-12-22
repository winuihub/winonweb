import type { LitElement, ReactiveController } from 'lit';

/**
 * Runs an element's layout rounding (see layout-round.ts) after its first layout and
 * whenever it can change: when one of the observed shadow elements gets another size, and
 * when fonts arrive. `queue()` asks for a run after a change that neither shows.
 */
export class LayoutRounding implements ReactiveController {
  readonly #host: LitElement;
  readonly #selector: string;
  readonly #round: () => void;
  #observer: ResizeObserver | null = null;
  #observing = false;
  #frame = 0;

  constructor(host: LitElement, selector: string, round: () => void) {
    this.#host = host;
    this.#selector = selector;
    this.#round = round;
    host.addController(this);
  }

  readonly queue = (): void => {
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(() => {
      if (this.#host.isConnected) this.#round();
    });
  };

  hostConnected(): void {
    if (this.#host.hasUpdated) this.#observe();
    document.fonts?.addEventListener('loadingdone', this.queue);
  }

  hostUpdated(): void {
    if (this.#host.isConnected) this.#observe();
  }

  hostDisconnected(): void {
    this.#observer?.disconnect();
    this.#observing = false;
    document.fonts?.removeEventListener('loadingdone', this.queue);
    cancelAnimationFrame(this.#frame);
  }

  #observe(): void {
    if (this.#observing || typeof ResizeObserver === 'undefined') return;
    this.#observing = true;
    this.#observer ??= new ResizeObserver(this.queue);
    for (const el of this.#host.renderRoot.querySelectorAll(this.#selector)) this.#observer.observe(el);
  }
}
