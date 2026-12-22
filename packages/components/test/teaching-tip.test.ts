import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinTeachingTip } from '../src/index.js';
import {
  choosePlacement,
  fallbackOrder,
  growthOrigin,
  mirrored,
  tailOf,
  targetedPosition,
  untargetedPosition,
} from '../src/teaching-tip/placement.js';
import { axNode, cleanup, fixture, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

afterEach(async () => {
  cleanup();
  window.scrollTo(0, 0);
  await userEvent.click(document.body, { position: { x: 1, y: 1 } }).catch(() => {});
});

const rect = (el: Element) => el.getBoundingClientRect();
const tipOf = (root: HTMLElement) => root.querySelector('win-teaching-tip') as WinTeachingTip;
/** The whole box, gutter included. */
const popup = (t: Element) => shadow(t, '.popup');
/** The visible body, inside its border. */
const surface = (t: Element) => part(t, 'surface');
const isShown = (t: Element) => getComputedStyle(popup(t)).display !== 'none';
const view = () => ({ width: document.documentElement.clientWidth, height: document.documentElement.clientHeight });

/** Until the element has nothing left to render (a placement is rendered in a second pass). */
async function rendered(t: WinTeachingTip): Promise<void> {
  while (!(await t.updateComplete));
}

/** Skip the running animation. */
const atRest = (t: Element): void => {
  for (const a of popup(t).getAnimations()) a.finish();
};

async function open(t: WinTeachingTip): Promise<void> {
  t.open = true;
  await rendered(t);
  atRest(t);
  await vi.waitFor(() => expect(popup(t).getAnimations()).toHaveLength(0));
}

const closes = (t: Element) => vi.waitFor(() => expect(isShown(t)).toBe(false));

/** The innermost focused element, through shadow roots. */
const deepActive = (): Element | null => {
  let a: Element | null = document.activeElement;
  while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
  return a;
};

/** A target at a fixed place in the window, and a tip for it. */
const at = (left: number, top: number, attrs = '', content = '', wrap = '') => `<div ${wrap}>
  <win-button id="target" style="position: fixed; left: ${left}px; top: ${top}px; width: 120px">Target</win-button>
  <win-teaching-tip anchor="target" heading="This is the title" subtitle="And this is the subtitle" ${attrs}>${content}</win-teaching-tip>
</div>`;

/** A target in the middle, with room above and below. */
const middle = (attrs = '', content = '', wrap = '') =>
  at(Math.round(view().width / 2) - 60, Math.round(view().height / 2) - 16, attrs, content, wrap);

const loose = (attrs = '', content = '') => `<div>
  <win-teaching-tip heading="This is the title" subtitle="And this is the subtitle" ${attrs}>${content}</win-teaching-tip>
</div>`;

const NARROW = 'style="--win-teaching-tip-min-width: 48px"';

describe('TeachingTip placement', () => {
  it('falls back by side: the preferred place, its opposite, then the others', () => {
    expect(fallbackOrder('auto')).toEqual([
      'top', 'bottom', 'left', 'right', 'top-left', 'top-right', 'bottom-left', 'bottom-right',
      'left-top', 'left-bottom', 'right-top', 'right-bottom', 'center',
    ]);
    expect(fallbackOrder('bottom').slice(0, 8)).toEqual([
      'bottom', 'top', 'left', 'right', 'bottom-left', 'bottom-right', 'top-left', 'top-right',
    ]);
    expect(fallbackOrder('right').slice(0, 8)).toEqual([
      'right', 'left', 'top', 'bottom', 'right-top', 'right-bottom', 'left-top', 'left-bottom',
    ]);
    expect(fallbackOrder('left-bottom').slice(0, 4)).toEqual(['left-bottom', 'left', 'right', 'top']);
    expect(fallbackOrder('center')[0]).toBe('center');
  });

  const tip = { width: 320, height: 80 };
  const window = { width: 1000, height: 800 };
  const target = (left: number, top: number) => ({ left, top, width: 100, height: 32 });

  it('takes the first place with room', () => {
    expect(choosePlacement(tip, target(450, 400), window, 'auto')).toBe('top');
    expect(choosePlacement(tip, target(450, 400), window, 'right-top')).toBe('right-top');
    // No room above.
    expect(choosePlacement(tip, target(450, 80), window, 'auto')).toBe('bottom');
    // In a corner, a tip over the middle of the target would leave the window.
    expect(choosePlacement(tip, target(0, 0), window, 'auto')).toBe('bottom-right');
    expect(choosePlacement(tip, target(900, 0), window, 'top')).toBe('bottom-left');
    expect(choosePlacement(tip, target(900, 768), window, 'bottom')).toBe('top-left');
    // At the left edge, half way down: beside it.
    expect(choosePlacement(tip, target(0, 400), window, 'auto')).toBe('right');
  });

  it('needs its box and 8 more', () => {
    expect(choosePlacement(tip, target(450, 88), window, 'top')).toBe('top');
    expect(choosePlacement(tip, target(450, 87), window, 'top')).toBe('bottom');
    expect(choosePlacement(tip, target(328, 400), window, 'left')).toBe('left');
    expect(choosePlacement(tip, target(327, 400), window, 'left')).toBe('right');
  });

  it('goes nowhere when the tip does not fit, or its target is out of the window', () => {
    expect(choosePlacement({ width: 320, height: 500 }, target(150, 284), { width: 400, height: 600 }, 'auto')).toBe(null);
    expect(choosePlacement(tip, target(450, -60), window, 'top')).toBe('bottom');
    expect(choosePlacement(tip, target(450, 900), window, 'auto')).toBe('top');
  });

  it('keeps the tail off the hero content', () => {
    const hero = (placement: 'auto' | 'top' | 'bottom', height = 200) => ({ height, contentHeight: 100, placement });
    expect(choosePlacement(tip, target(450, 400), window, 'left', hero('auto'))).toBe('top');
    expect(choosePlacement(tip, target(450, 400), window, 'left', hero('auto', 60))).toBe('left');
    expect(choosePlacement(tip, target(450, 400), window, 'top', hero('bottom'))).toBe('bottom');
    expect(choosePlacement(tip, target(450, 400), window, 'bottom', hero('top'))).toBe('top');
  });

  it('positions beside the target', () => {
    const t = target(450, 400);
    const pos = (p: Parameters<typeof targetedPosition>[2], margin = 0) => {
      const { left, top } = targetedPosition(tip, t, p, margin);
      return [left, top];
    };
    expect(pos('top')).toEqual([340, 320]);
    expect(pos('top', 10)).toEqual([340, 310]);
    expect(pos('top-right')).toEqual([472, 320]);
    expect(pos('top-left')).toEqual([208, 320]);
    expect(pos('bottom')).toEqual([340, 432]);
    expect(pos('bottom', 10)).toEqual([340, 442]);
    expect(pos('left')).toEqual([130, 376]);
    expect(pos('left-top')).toEqual([130, 364]);
    expect(pos('right')).toEqual([550, 376]);
    expect(pos('right-bottom', 10)).toEqual([560, 388]);
    expect(pos('center')).toEqual([340, 336]);
  });

  it('positions at the window edges without one', () => {
    const pos = (p: Parameters<typeof untargetedPosition>[2], margin = 0) => {
      const { left, top } = untargetedPosition(tip, window, p, margin);
      return [left, top];
    };
    expect(pos('auto')).toEqual([340, 696]);
    expect(pos('bottom', 20)).toEqual([340, 676]);
    expect(pos('top')).toEqual([340, 24]);
    expect(pos('left')).toEqual([24, 360]);
    expect(pos('right-bottom')).toEqual([656, 696]);
    expect(pos('center')).toEqual([340, 360]);
  });

  it('tails, growth origins and mirroring', () => {
    expect(tailOf('top')).toEqual({ edge: 'bottom', align: 'center' });
    expect(tailOf('top-right')).toEqual({ edge: 'bottom', align: 'near' });
    expect(tailOf('left-top')).toEqual({ edge: 'right', align: 'far' });
    expect(tailOf('center')).toEqual({ edge: 'bottom', align: 'center' });
    expect(growthOrigin('top', tip)).toEqual({ x: 160, y: 72 });
    expect(growthOrigin('bottom-left', tip)).toEqual({ x: 301, y: 8 });
    expect(growthOrigin('right', tip)).toEqual({ x: 8, y: 40 });
    expect(mirrored('top-right')).toBe('top-left');
    expect(mirrored('left-bottom')).toBe('right-bottom');
    expect(mirrored('bottom')).toBe('bottom');
  });
});

describe('win-teaching-tip', () => {
  it('opens above its target, centred, its tail in the 8px between them', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    expect(isShown(tip)).toBe(false);
    await open(tip);
    const box = rect(popup(tip));
    const button = rect(root.querySelector('#target')!);
    // 320 x 80 with its gutter: a body of 304 x 64.
    expect([box.width, box.height]).toEqual([320, 80]);
    const body = rect(surface(tip));
    expect([body.width, body.height]).toEqual([302, 62]);
    expect(button.top - box.bottom).toBe(0);
    expect(Math.abs(box.left + 160 - (button.left + button.width / 2))).toBeLessThanOrEqual(0.5);
    expect(popup(tip).dataset.tail).toBe('bottom');
    const tail = rect(shadow(tip, '.tail'));
    expect([tail.width, tail.height]).toEqual([22, 9]);
    expect(tail.bottom).toBe(box.bottom);
    expect(tail.left + 11).toBe(box.left + 160);
  });

  it('the Gallery sample: 12 margins, 19px lines, the icon 12 before the titles', async () => {
    const root = await fixture(middle(NARROW, '<span slot="icon">&#xE72C;</span>'));
    const tip = tipOf(root);
    await open(tip);
    const body = rect(surface(tip));
    const icon = rect(tip.querySelector('[slot="icon"]')!);
    const title = rect(part(tip, 'heading'));
    const subtitle = rect(part(tip, 'subtitle'));
    expect(body.height).toBe(62);
    expect(icon.left - body.left).toBe(12);
    expect(rect(shadow(tip, '.icon')).width).toBe(20);
    expect(title.left - body.left).toBe(44);
    expect([title.height, subtitle.height]).toEqual([19, 19]);
    // At 200% a TextBlock's baseline is a device pixel down.
    expect(title.top - body.top).toBe(12.5);
    expect(subtitle.top - title.top).toBe(19);
    // 28 and the 12 margin after the titles, for the X.
    expect(body.right - title.right).toBe(40);
    const s = getComputedStyle(part(tip, 'heading'));
    expect([s.fontSize, s.fontWeight]).toEqual(['14px', '600']);
    expect(getComputedStyle(part(tip, 'subtitle')).fontWeight).toBe('400');
  });

  it('SolidBackgroundFillColorTertiary, a 1px SurfaceStrokeColorDefault ring, radius 8, the flyout shadow', async () => {
    for (const theme of ['light', 'dark'] as const) {
      const root = await fixture(middle(), theme);
      const tip = tipOf(root);
      await open(tip);
      const s = getComputedStyle(surface(tip));
      expect(rgba(s.backgroundColor)).toEqual(rgba(tokenValue(tip, '--win-solid-background-fill-color-tertiary')));
      expect(s.borderTopLeftRadius).toBe('7.5px');
      expect(rgba(s.color)).toEqual(rgba(tokenValue(tip, '--win-text-fill-color-primary')));
      const probe = document.createElement('div');
      probe.style.boxShadow = '0 0 0 1px var(--win-surface-stroke-color-default), 0 8px 10px 1px var(--win-shadow-color-flyout)';
      root.append(probe);
      expect(s.boxShadow).toBe(getComputedStyle(probe).boxShadow);
      const tail = getComputedStyle(shadow(tip, '.tail'));
      expect(rgba(tail.fill)).toEqual(rgba(s.backgroundColor));
      cleanup();
    }
  });

  it('light dismiss is acrylic', async () => {
    const root = await fixture(middle('light-dismiss'));
    const tip = tipOf(root);
    await open(tip);
    const s = getComputedStyle(surface(tip));
    if (CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')) {
      expect(rgba(s.backgroundColor)).toEqual(rgba(tokenValue(tip, '--win-acrylic-in-app-fill-color-default')));
      expect(s.backdropFilter || s.getPropertyValue('-webkit-backdrop-filter')).toContain('blur');
    }
  });

  it('MaxWidth 336 wraps text; MaxHeight 520 scrolls', async () => {
    const root = await fixture(loose('', `<p style="margin: 0">${'word '.repeat(600)}</p>`));
    const tip = tipOf(root);
    await open(tip);
    const box = rect(popup(tip));
    expect(box.width).toBe(Math.min(336, view().width));
    expect(box.height).toBe(Math.min(520, view().height));
    const scroller = shadow(tip, '.scroller');
    expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    expect(rect(part(tip, 'close-button')).top).toBe(rect(surface(tip)).top);
  });

  it("rounds the close button's focus ring as a Button's", async () => {
    const root = await fixture(middle(NARROW));
    const tip = tipOf(root);
    await open(tip);
    const target = root.querySelector<HTMLElement>('#target')!;
    target.focus();
    await userEvent.tab();
    expect(part(tip, 'close-button').matches(':focus-visible')).toBe(true);
    const ring = getComputedStyle(shadow(tip, '.close-face'), '::after');
    expect(ring.outlineStyle).toBe('solid');
    expect(ring.borderTopRightRadius).toBe(getComputedStyle(shadow(target, '.focus-ring')).borderTopRightRadius);
    expect([ring.width, ring.height]).toEqual(['32px', '32px']); // around the visible square
  });

  it('untargeted: at the bottom of the window, 24 up and no tail', async () => {
    const root = await fixture(loose());
    const tip = tipOf(root);
    await open(tip);
    let box = rect(popup(tip));
    expect(view().height - box.bottom).toBe(24);
    expect(Math.abs(box.left + box.width / 2 - view().width / 2)).toBeLessThanOrEqual(0.5);
    expect(getComputedStyle(shadow(tip, '.tail')).display).toBe('none');

    tip.placementMargin = 20;
    tip.placement = 'top-right';
    await rendered(tip);
    box = rect(popup(tip));
    expect([box.top, view().width - box.right]).toEqual([44, 44]);

    tip.tail = 'visible';
    await rendered(tip);
    expect(getComputedStyle(shadow(tip, '.tail')).display).toBe('block');
  });

  it('placement, placement-margin and tail', async () => {
    const root = await fixture(middle('placement="bottom" placement-margin="10" tail="collapsed"'));
    const tip = tipOf(root);
    await open(tip);
    const button = rect(root.querySelector('#target')!);
    expect(rect(popup(tip)).top - button.bottom).toBe(10);
    expect(getComputedStyle(shadow(tip, '.tail')).display).toBe('none');
    tip.tail = 'auto';
    tip.placementMargin = 0;
    await rendered(tip);
    expect(rect(popup(tip)).top).toBe(button.bottom);
    expect(popup(tip).dataset.tail).toBe('top');
    const tail = rect(shadow(tip, '.tail'));
    expect(tail.top).toBe(button.bottom);

    tip.style.setProperty('--win-teaching-tip-min-width', '48px');
    tip.heading = 'Hi';
    tip.subtitle = '';
    tip.placement = 'right';
    await rendered(tip);
    expect(popup(tip).dataset.tail).toBe('left');
    expect(rect(popup(tip)).left).toBe(button.right);
    expect(rect(shadow(tip, '.tail')).left).toBe(button.right);
    expect(rect(shadow(tip, '.tail')).width).toBe(9);
  });

  it('a corner placement puts the tail 28 from that end', async () => {
    const root = await fixture(at(40, 400, 'placement="bottom-right"'));
    const tip = tipOf(root);
    await open(tip);
    const tail = rect(shadow(tip, '.tail'));
    expect(popup(tip).dataset.tailAlign).toBe('near');
    expect(rect(popup(tip)).left).toBe(100 - 28);
    expect(tail.left + 11).toBe(100);
  });

  it('is mirrored in a right-to-left page', async () => {
    const root = await fixture(at(view().width - 160, 400, 'placement="bottom-right"', '', 'dir="rtl"'));
    const tip = tipOf(root);
    await open(tip);
    const box = rect(popup(tip));
    expect(popup(tip).dataset.tailAlign).toBe('far');
    expect(box.right).toBe(view().width - 100 + 28);
    expect(rect(shadow(tip, '.tail')).left + 11).toBe(view().width - 100);
    expect(rect(part(tip, 'close-button')).left).toBe(rect(surface(tip)).left);
  });

  it('points at `target` when it is set', async () => {
    const root = await fixture(`${loose()}`);
    const tip = tipOf(root);
    const other = document.createElement('div');
    other.style.cssText = 'position: fixed; left: 150px; top: 300px; width: 100px; height: 20px';
    root.append(other);
    tip.target = other;
    await open(tip);
    expect(rect(popup(tip)).bottom).toBe(300);
  });

  it('does not open where it fits nowhere', async () => {
    const root = await fixture(middle('', `<div style="height: ${view().height}px"></div>`));
    const tip = tipOf(root);
    const events: string[] = [];
    for (const type of ['closing', 'closed']) tip.addEventListener(type, () => events.push(type));
    tip.open = true;
    await rendered(tip);
    expect(tip.open).toBe(false);
    expect(isShown(tip)).toBe(false);
    expect(events).toEqual(['closing', 'closed']);
  });

  it('follows its target when the page scrolls, staying on the side it opened', async () => {
    const root = await fixture(`<div style="height: 3000px; padding: 400px 0 0 140px">
      <win-button id="t" style="width: 120px">Target</win-button>
      <win-teaching-tip anchor="t" heading="Title"></win-teaching-tip>
    </div>`);
    const tip = tipOf(root);
    await open(tip);
    const gap = () => rect(root.querySelector('#t')!).top - rect(popup(tip)).bottom;
    const start = gap();
    window.scrollTo(0, 390);
    await vi.waitFor(() => expect(rect(popup(tip)).bottom).toBeLessThan(150));
    await vi.waitFor(() => expect(Math.abs(gap() - start)).toBeLessThanOrEqual(0.5));
    expect(popup(tip).dataset.tail).toBe('bottom');
  });

  it('buttons: 12 below, 8 apart, equal columns, 32 tall', async () => {
    const root = await fixture(middle('action-button-text="Try" close-button-text="Not now" action-button-appearance="accent"'));
    const tip = tipOf(root);
    await open(tip);
    const a = rect(part(tip, 'action-button'));
    const c = rect(part(tip, 'close-button'));
    const body = rect(surface(tip));
    expect(a.left - body.left).toBe(12);
    expect(c.left - a.right).toBeCloseTo(8, 1);
    expect(a.width).toBeCloseTo(c.width, 1);
    expect(body.right - c.right).toBeCloseTo(12, 1);
    expect([a.height, c.height]).toEqual([32, 32]);
    // 12 + 19 + 19 + 12 + 32 + 12.
    expect(body.height).toBe(106);
    expect(part(tip, 'action-button').getAttribute('appearance')).toBe('accent');
    expect(shadow(tip, '[part~="close-button"]').localName).toBe('win-button');
  });

  it('a column is never narrower than its button; one button fills the row', async () => {
    const root = await fixture(middle(`${NARROW} action-button-text="A much longer label" close-button-text="OK"`));
    const tip = tipOf(root);
    await open(tip);
    const a = rect(part(tip, 'action-button')).width;
    const c = rect(part(tip, 'close-button')).width;
    expect(a).toBeGreaterThan(c);
    expect(a + c + 8).toBeCloseTo(rect(shadow(tip, '.actions')).width, 1);
    tip.closeButtonText = '';
    await rendered(tip);
    expect(rect(part(tip, 'action-button')).width).toBeCloseTo(rect(shadow(tip, '.actions')).width, 1);
  });

  it('the X: 40 square in the corner, its face 32; gone with a footer close button or light dismiss', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    await open(tip);
    const x = part(tip, 'close-button');
    const body = rect(surface(tip));
    const box = rect(x);
    expect([box.width, box.height, box.top - body.top, body.right - box.right]).toEqual([40, 40, 0, 0]);
    const face = rect(shadow(tip, '.close-face'));
    expect([face.width, face.height, face.left - box.left]).toEqual([32, 32, 4]);
    expect(x.getAttribute('aria-label')).toBe('Close');
    tip.lightDismiss = true;
    await rendered(tip);
    expect(tip.shadowRoot!.querySelector('.close')).toBe(null);
    expect(rect(surface(tip)).right - rect(part(tip, 'heading')).right).toBe(12);
    tip.lightDismiss = false;
    tip.closeButtonText = 'Got it';
    await rendered(tip);
    expect(tip.shadowRoot!.querySelector('.close')).toBe(null);
  });

  it('hero content spans the tip, at the end away from the tail', async () => {
    const root = await fixture(middle('', '<div slot="hero" style="height: 60px"></div>'));
    const tip = tipOf(root);
    await open(tip);
    const hero = () => rect(part(tip, 'hero'));
    expect(hero().width).toBe(rect(surface(tip)).width);
    expect(hero().top).toBe(rect(surface(tip)).top);
    expect(rect(surface(tip)).height).toBe(122);
    tip.placement = 'bottom';
    await rendered(tip);
    expect(hero().bottom).toBe(rect(surface(tip)).bottom);
    tip.heroPlacement = 'top';
    await rendered(tip);
    // Its tail may not touch the hero: the tip goes back above.
    expect(popup(tip).dataset.tail).toBe('bottom');
    expect(hero().top).toBe(rect(surface(tip)).top);
  });

  it('the X closes it: closebuttonclick, closing, closed', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    const events: string[] = [];
    tip.addEventListener('closebuttonclick', () => events.push('click'));
    tip.addEventListener('closing', (e) => events.push(`closing ${(e as CustomEvent).detail.reason}`));
    tip.addEventListener('closed', (e) => events.push(`closed ${(e as CustomEvent).detail.reason}`));
    await open(tip);
    await userEvent.click(part(tip, 'close-button'));
    expect(tip.open).toBe(false);
    await closes(tip);
    expect(events).toEqual(['click', 'closing close-button', 'closed close-button']);
  });

  it('the action button leaves it open', async () => {
    const root = await fixture(middle('action-button-text="Try it"'));
    const tip = tipOf(root);
    const clicked = vi.fn();
    tip.addEventListener('actionbuttonclick', clicked);
    await open(tip);
    await userEvent.click(part(tip, 'action-button'));
    expect(clicked).toHaveBeenCalledOnce();
    expect(tip.open).toBe(true);
  });

  it('closing can be cancelled', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    const closed = vi.fn();
    const keep = (e: Event) => e.preventDefault();
    tip.addEventListener('closing', keep);
    tip.addEventListener('closed', closed);
    await open(tip);
    tip.open = false;
    await rendered(tip);
    expect(tip.open).toBe(true);
    expect(tip.hasAttribute('open')).toBe(true);
    expect(isShown(tip)).toBe(true);
    tip.removeEventListener('closing', keep);
    tip.open = false;
    await rendered(tip);
    await closes(tip);
    expect(closed).toHaveBeenCalledOnce();
    expect(closed.mock.calls[0][0].detail.reason).toBe('programmatic');
  });

  it('without light dismiss it stays through outside presses and Escape', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    await open(tip);
    const clicked = vi.fn();
    root.querySelector('#target')!.addEventListener('click', clicked);
    await userEvent.click(root.querySelector('#target')!);
    await userEvent.keyboard('{Escape}');
    await rendered(tip);
    expect(tip.open).toBe(true);
    expect(clicked).toHaveBeenCalledOnce();
  });

  it('light dismiss: an outside press closes it and does nothing else', async () => {
    const root = await fixture(middle('light-dismiss'));
    const tip = tipOf(root);
    const clicked = vi.fn();
    const button = root.querySelector('#target')!;
    button.addEventListener('click', clicked);
    let reason = '';
    tip.addEventListener('closed', (e) => (reason = (e as CustomEvent).detail.reason));
    await open(tip);
    await userEvent.click(part(tip, 'heading'));
    expect(tip.open).toBe(true);
    await userEvent.click(button);
    expect(tip.open).toBe(false);
    expect(clicked).not.toHaveBeenCalled();
    await closes(tip);
    expect(reason).toBe('light-dismiss');
    await userEvent.click(button);
    expect(clicked).toHaveBeenCalledOnce();
  });

  it('light dismiss: Escape and losing the window close it', async () => {
    const root = await fixture(middle('light-dismiss'));
    const tip = tipOf(root);
    await open(tip);
    await userEvent.keyboard('{Escape}');
    expect(tip.open).toBe(false);
    await closes(tip);
    await open(tip);
    window.dispatchEvent(new Event('blur'));
    expect(tip.open).toBe(false);
    await closes(tip);
  });

  it('a light-dismiss tip takes focus and gives it back', async () => {
    const root = await fixture(middle('light-dismiss action-button-text="Try it"', '<a href="#x" id="link">More</a>'));
    const tip = tipOf(root);
    const button = root.querySelector('#target') as HTMLElement;
    button.focus();
    await open(tip);
    expect(document.activeElement).toBe(root.querySelector('#link'));
    await userEvent.keyboard('{Escape}');
    await closes(tip);
    expect(document.activeElement).toBe(button);

    root.querySelector('#link')!.remove();
    await open(tip);
    expect(tip.shadowRoot!.activeElement).toBe(part(tip, 'action-button'));
    tip.open = false;
    await rendered(tip);
    await closes(tip);
    tip.actionButtonText = '';
    await rendered(tip);
    await open(tip);
    expect(deepActive()).toBe(popup(tip));
  });

  it('another tip leaves focus alone and is read out', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    const button = root.querySelector('#target') as HTMLElement;
    button.focus();
    await open(tip);
    expect(document.activeElement).toBe(button);
    const region = shadow(tip, '.announcer');
    expect(region.getAttribute('aria-live')).toBe('polite');
    await vi.waitFor(() => expect(region.textContent).toBe('This is the title. And this is the subtitle'));
  });

  it('closing with focus inside gives it to its target', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    await open(tip);
    part(tip, 'close-button').focus();
    await userEvent.keyboard('{Enter}');
    expect(tip.open).toBe(false);
    await closes(tip);
    expect(document.activeElement).toBe(root.querySelector('#target'));
  });

  it('is a dialog with light dismiss, otherwise a region, named by its heading', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    await open(tip);
    expect(popup(tip).getAttribute('role')).toBe('region');
    tip.lightDismiss = true;
    await rendered(tip);
    expect(popup(tip).getAttribute('role')).toBe('dialog');
    if (isChromium) {
      const ax = await axNode(popup(tip));
      expect([ax.role, ax.name]).toEqual(['dialog', 'This is the title']);
    }
    tip.label = 'Tip';
    await rendered(tip);
    expect(popup(tip).getAttribute('aria-label')).toBe('Tip');
  });

  it('grows from its tail over 300ms and shrinks to it over 200ms', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    tip.open = true;
    await rendered(tip);
    let [a] = popup(tip).getAnimations();
    a.pause();
    expect(a.effect!.getComputedTiming().duration).toBe(300);
    a.currentTime = 0;
    expect(new DOMMatrix(getComputedStyle(popup(tip)).transform).a).toBeCloseTo(0.01, 4);
    expect(getComputedStyle(popup(tip)).transformOrigin).toBe('160px 72px');
    a.finish();
    await vi.waitFor(() => expect(popup(tip).getAnimations()).toHaveLength(0));
    expect(getComputedStyle(popup(tip)).transform).toBe('none');

    tip.open = false;
    await rendered(tip);
    [a] = popup(tip).getAnimations();
    expect(a.effect!.getComputedTiming().duration).toBe(200);
    // Down to 20 x 20.
    expect((a.effect as KeyframeEffect).getKeyframes().at(-1)!.transform).toBe('scale(0.0625, 0.25)');
    expect(popup(tip).inert).toBe(true);
    a.finish();
    await closes(tip);
  });

  it('measures at full size while it grows', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    tip.open = true;
    await rendered(tip);
    await nextFrame();
    tip.subtitle = 'Changed';
    await rendered(tip);
    atRest(tip);
    await vi.waitFor(() => expect(popup(tip).getAnimations()).toHaveLength(0));
    const body = rect(surface(tip));
    expect([body.width, body.height]).toEqual([302, 62]);
    expect(rect(popup(tip)).bottom).toBe(rect(root.querySelector('#target')!).top);
  });

  it('reopens while it is closing', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    await open(tip);
    tip.open = false;
    await rendered(tip);
    tip.open = true;
    await rendered(tip);
    atRest(tip);
    await wait(350);
    expect(tip.open).toBe(true);
    expect(isShown(tip)).toBe(true);
    expect(popup(tip).inert).toBe(false);
  });

  it('can start open, and leaves nothing behind when removed', async () => {
    const root = await fixture(middle('open light-dismiss'));
    const tip = tipOf(root);
    await rendered(tip);
    expect(isShown(tip)).toBe(true);
    tip.remove();
    expect(popup(tip).classList.contains('shown')).toBe(false);
    const clicked = vi.fn();
    root.querySelector('#target')!.addEventListener('click', clicked);
    await settle(root);
    await userEvent.click(root.querySelector('#target')!);
    expect(clicked).toHaveBeenCalledOnce();
    root.append(tip);
    await rendered(tip);
    expect(isShown(tip)).toBe(true);
  });

  it('a press in the gutter around it goes to the page', async () => {
    const root = await fixture(middle());
    const tip = tipOf(root);
    await open(tip);
    const box = rect(popup(tip));
    const hit = document.elementFromPoint(box.left + 3, box.top + 30);
    expect(hit).not.toBe(tip);
    expect(document.elementFromPoint(box.left + 20, box.top + 30)).toBe(tip);
  });
});
