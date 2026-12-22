import '@winonweb/tokens/tokens.css';
import '../src/index.js';
import { cdp, server } from 'vitest/browser';
import type { LitElement } from 'lit';

const containers: HTMLElement[] = [];

/** Render markup into a fresh container and wait for every Lit element in it to render. */
export async function fixture<T extends Element = HTMLElement>(markup: string, theme?: 'light' | 'dark'): Promise<T> {
  const container = document.createElement('div');
  if (theme) container.dataset.winTheme = theme;
  container.innerHTML = markup;
  document.body.append(container);
  containers.push(container);
  await settle(container);
  return container.firstElementChild as T;
}

/** Wait for all Lit elements under `root` to finish updating. */
export async function settle(root: ParentNode = document): Promise<void> {
  const els = [...root.querySelectorAll('*')].filter((e): e is LitElement => 'updateComplete' in e);
  await Promise.all(els.map((e) => e.updateComplete));
}

export function cleanup(): void {
  for (const c of containers.splice(0)) c.remove();
}

/** A shadow part of a control. */
export function part(el: Element, name: string): HTMLElement {
  const found = el.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
  if (!found) throw new Error(`no part "${name}" in <${el.localName}>`);
  return found;
}

export function shadow(el: Element, selector: string): HTMLElement {
  const found = el.shadowRoot?.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`no "${selector}" in <${el.localName}>`);
  return found;
}

/** The ElementInternals a control exposes its role and states through. */
export function internals(el: Element): ElementInternals {
  return (el as unknown as { internals: ElementInternals }).internals;
}

/**
 * What a token resolves to at `where` for a given CSS property, measured with a probe
 * element so light-dark() resolves exactly as it does for the control.
 */
export function tokenValue(where: Element, token: string, property: 'color' | 'background-color' = 'background-color'): string {
  const probe = document.createElement('span');
  probe.style.setProperty(property, `var(${token})`);
  (where.parentElement ?? document.body).append(probe);
  const value = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return value;
}

/** The box of a menu or list with its border, which is a ring of its shadow in its margin. */
export function outerRect(el: Element): DOMRect {
  const r = el.getBoundingClientRect();
  const s = getComputedStyle(el);
  const [top, right, bottom, left] = [s.marginTop, s.marginRight, s.marginBottom, s.marginLeft].map(parseFloat);
  return new DOMRect(r.left - left, r.top - top, r.width + left + right, r.height + top + bottom);
}

/** The color of an element's first shadow: that ring. */
export function ringColor(el: Element): [number, number, number, number] {
  return rgba(getComputedStyle(el).boxShadow.match(/^[a-z]+\([^)]*\)/)![0]);
}

/** Normalize any CSS color string to [r, g, b, a] (0-255, alpha 0-1, 2 decimals). */
export function rgba(color: string): [number, number, number, number] {
  const srgb = color.match(/^color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)(?:\s*\/\s*([\d.e-]+))?\)$/);
  if (srgb) {
    const [r, g, b] = srgb.slice(1, 4).map((v) => Math.round(Number(v) * 255));
    return [r, g, b, Math.round(Number(srgb[4] ?? 1) * 100) / 100];
  }
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  // fillStyle normalizes to #rrggbb or rgba(...)
  const s = String(ctx.fillStyle);
  if (s.startsWith('#')) {
    return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1];
  }
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (!m) throw new Error(`unparsed color ${color}`);
  const [r, g, b, a = '1'] = m[1].split(',').map((x) => x.trim());
  return [Number(r), Number(g), Number(b), Math.round(Number(a) * 100) / 100];
}

/** WinUI #AARRGGBB -> [r, g, b, a] in the same normalization as `rgba`. */
export function argb(hex: string): [number, number, number, number] {
  const h = hex.replace('#', '');
  return rgba(`rgba(${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}, ${parseInt(h.slice(6, 8), 16)}, ${parseInt(h.slice(0, 2), 16) / 255})`);
}

/**
 * The fill color of an element: the first color of its fill gradient layer
 * (halfStrokeFill's linear one, or halfStrokeFillEllipse's radial one after its
 * `closest-side` shape) if it has one, else its background-color.
 */
export function fill(el: Element, pseudo?: string): [number, number, number, number] {
  const s = getComputedStyle(el, pseudo);
  const m = s.backgroundImage.match(/(?:linear|radial)-gradient\((?:[^,(]*,\s*)?((?:rgba?|color)\([^)]*\))/);
  return rgba(m ? m[1] : s.backgroundColor);
}

export const isChromium = server.browser === 'chromium';
export const isWebKit = server.browser === 'webkit';

interface AXNode {
  role?: { value: string };
  name?: { value: string };
  value?: { value: unknown };
  properties?: Array<{ name: string; value: { value: unknown } }>;
}

/** Chromium only: the accessibility node the browser builds for an element. */
export async function axNode(
  el: Element,
): Promise<{ role: string; name: string; value: unknown; props: Record<string, unknown> }> {
  const id = `ax-${Math.random().toString(36).slice(2)}`;
  el.setAttribute('data-ax-probe', id);
  const session = cdp();
  try {
    await session.send('Accessibility.enable');
    // CDP evaluates in the top frame; the test runs in a same-origin iframe, and the
    // element may sit in a control's shadow root (a text box's inner input).
    const sel = `[data-ax-probe="${id}"]`;
    const { result } = (await session.send('Runtime.evaluate', {
      expression: `(function find(root) {
        const hit = root.querySelector('${sel}');
        if (hit) return hit;
        for (const el of root.querySelectorAll('*')) {
          if (el.shadowRoot) { const r = find(el.shadowRoot); if (r) return r; }
        }
        for (const f of root.querySelectorAll('iframe')) {
          try { const r = f.contentDocument && find(f.contentDocument); if (r) return r; } catch {}
        }
        return null;
      })(document)`,
    })) as { result: { objectId?: string } };
    if (!result.objectId) throw new Error('element not found through CDP');
    const { nodes } = (await session.send('Accessibility.getPartialAXTree', {
      objectId: result.objectId,
      fetchRelatives: false,
    })) as { nodes: AXNode[] };
    const node = nodes[0];
    const props: Record<string, unknown> = {};
    for (const p of node.properties ?? []) props[p.name] = p.value.value;
    return { role: node.role?.value ?? '', name: node.name?.value ?? '', value: node.value?.value, props };
  } finally {
    el.removeAttribute('data-ax-probe');
  }
}

export const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Wait for the CSS transitions that a new state starts in the fixtures. A fixed time is not enough: on a
 * slow machine an 83ms fade can still be running after 150ms.
 */
export async function transitioned(): Promise<void> {
  await wait(150);
  const running = (root: ParentNode): Animation[] =>
    [...root.querySelectorAll('*')].flatMap(({ shadowRoot }) =>
      shadowRoot ? [...shadowRoot.getAnimations().filter((a) => a instanceof CSSTransition), ...running(shadowRoot)] : [],
    );
  // A transition that another one replaces is cancelled, and `finished` rejects.
  await Promise.all(containers.flatMap(running).map((a) => a.finished.catch(() => {})));
}
