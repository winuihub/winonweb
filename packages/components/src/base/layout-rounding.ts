import type { LitElement, ReactiveController } from 'lit';
import { roundUpAll, type Rounding } from './layout-round.js';

/** What to round, as selectors in the shadow tree. */
export interface LayoutRoundingParts {
  /** Their heights are rounded up. */
  heights?: string;
  /** Their widths are rounded up. */
  widths?: string;
  /** What is measured or placed by the rounded sizes. It costs a layout for each element that has it. */
  after?: () => void;
}

/** Who waits for the next frame. All of them are measured together: see `roundUpAll`. */
const waiting = new Set<LayoutRounding>();
let frame = 0;

function roundWaiting(): void {
  frame = 0;
  const all = [...waiting];
  waiting.clear();
  roundUpAll(all.flatMap((r) => r.roundings()));
  for (const r of all) {
    try {
      r.after();
    } catch (error) {
      // One element's mistake is not the others'.
      reportError(error);
    }
  }
}

/**
 * Runs an element's layout rounding (see layout-round.ts) after its first layout and
 * whenever it can change: when one of the observed shadow elements gets another size, and
 * when fonts arrive. `queue()` asks for a run after a change that neither shows.
 */
export class LayoutRounding implements ReactiveController {
  readonly #host: LitElement;
  readonly #selector: string;
  readonly #parts: LayoutRoundingParts;
  #observer: ResizeObserver | null = null;
  #observing = false;

  /** `selector`: the shadow elements whose size the rounding depends on. */
  constructor(host: LitElement, selector: string, parts: LayoutRoundingParts) {
    this.#host = host;
    this.#selector = selector;
    this.#parts = parts;
    host.addController(this);
  }

  readonly queue = (): void => {
    waiting.add(this);
    frame ||= requestAnimationFrame(roundWaiting);
  };

  /** What to round now. */
  roundings(): Rounding[] {
    if (!this.#host.isConnected) return [];
    const { heights, widths } = this.#parts;
    const find = (selector: string | undefined, axis: Rounding[1]): Rounding[] =>
      selector ? [...this.#host.renderRoot.querySelectorAll<HTMLElement>(selector)].map((el) => [el, axis]) : [];
    return [...find(heights, 'minHeight'), ...find(widths, 'minWidth')];
  }

  /** When all is rounded. */
  after(): void {
    if (this.#host.isConnected) this.#parts.after?.();
  }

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
    waiting.delete(this);
  }

  #observe(): void {
    if (this.#observing || typeof ResizeObserver === 'undefined') return;
    this.#observing = true;
    this.#observer ??= new ResizeObserver(this.queue);
    for (const el of this.#host.renderRoot.querySelectorAll(this.#selector)) this.#observer.observe(el);
  }
}
