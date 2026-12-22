import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinExpander } from '../src/index.js';
import { pressUpDownChevron, turnUpDownChevron } from '../src/base/animated-chevron-up-down.js';
import { axNode, cleanup, fixture, isChromium, nextFrame, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

afterEach(cleanup);

const header = (el: WinExpander) => part(el, 'header');
const content = (el: WinExpander) => part(el, 'content');
const chevron = (el: WinExpander) => shadow(el, '.chevron');
const shown = (el: WinExpander) => getComputedStyle(content(el)).display !== 'none';
const rotation = (el: WinExpander) => getComputedStyle(chevron(el)).rotate;

const rel = (el: Element, child: Element) => {
  const a = el.getBoundingClientRect();
  const b = child.getBoundingClientRect();
  return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height, right: a.right - b.right };
};

const corners = (el: Element) => {
  const s = getComputedStyle(el);
  return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map(parseFloat);
};

/** Jump every running animation of the expander to its end. */
async function finish(el: WinExpander): Promise<void> {
  for (const node of [content(el), chevron(el)]) for (const a of node.getAnimations()) a.finish();
  // The finish event comes with a frame, and the render that hides the content after it.
  await nextFrame();
  await nextFrame();
  await settle();
  await wait(0);
}

const simple = (attrs = '') =>
  `<win-expander header="Header" ${attrs}>Some content that is wider than the header</win-expander>`;

describe('win-expander', () => {
  describe('layout', () => {
    it('is 48 tall and as wide as its header while collapsed', async () => {
      const el = await fixture<WinExpander>(simple());
      await wait(50);
      expect(shown(el)).toBe(false);
      expect(el.getBoundingClientRect().height).toBe(48);
      const label = rel(el, part(el, 'label'));
      const box = rel(el, part(el, 'chevron'));
      expect(label.x).toBe(17); // border 1 + padding 16
      expect([box.w, box.h, box.y]).toEqual([32, 32, 8]);
      expect(box.right).toBeCloseTo(9, 3); // margin 8 + border 1
      expect(box.x - label.x - label.w).toBeCloseTo(20, 3);
    });

    it('is as wide as the wider of header and content while expanded', async () => {
      const el = await fixture<WinExpander>(simple());
      const collapsed = el.getBoundingClientRect().width;
      el.expanded = true;
      await settle();
      expect(el.getBoundingClientRect().width).toBeGreaterThan(collapsed + 50);
    });

    it('never gets narrower than 96', async () => {
      const el = await fixture<WinExpander>('<win-expander header="A">B</win-expander>');
      expect(el.getBoundingClientRect().width).toBe(96);
    });

    it('rounds its natural width up to the device pixel, and keeps a width of its own', async () => {
      const root = await fixture(`<div><win-expander header="This text is in the header">x</win-expander>
        <win-expander header="Header" style="width: 200.3px">x</win-expander></div>`);
      const [natural, sized] = [...root.querySelectorAll('win-expander')];
      // On the next frame, which a busy machine can take long to give.
      await vi.waitFor(() => {
        const w = natural.getBoundingClientRect().width * devicePixelRatio;
        expect(Math.abs(w - Math.round(w))).toBeLessThan(0.05);
      });
      expect(shadow(sized, '.root').style.minWidth).toBe('');
    });

    it('puts the content below the header, 16 of padding and no top border', async () => {
      const el = await fixture<WinExpander>(simple('expanded'));
      await wait(50);
      const body = rel(el, content(el));
      expect(body.y).toBe(48);
      const s = getComputedStyle(content(el));
      expect([s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth]).toEqual(['0px', '1px', '1px', '1px']);
      expect(s.paddingTop).toBe('16px');
      expect(el.getBoundingClientRect().height).toBe(48 + body.h);
      expect(body.h).toBeGreaterThanOrEqual(51.5);
      expect(body.h).toBeLessThanOrEqual(52);
    });

    it('puts the content above the header with expand-direction="up"', async () => {
      const el = await fixture<WinExpander>(simple('expanded expand-direction="up"'));
      expect(rel(el, content(el)).y).toBe(0);
      expect(rel(el, header(el)).y).toBeCloseTo(content(el).getBoundingClientRect().height, 3);
      expect(getComputedStyle(content(el)).borderTopWidth).toBe('1px');
      expect(getComputedStyle(content(el)).borderBottomWidth).toBe('0px');
    });

    it('rounds only the corners away from the seam while expanded', async () => {
      const root = await fixture(`<div>${simple()}${simple('expanded')}${simple('expanded expand-direction="up"')}</div>`);
      const [closed, down, up] = [...root.querySelectorAll('win-expander')];
      // The middle of the 1px stroke has the CornerRadius of 4.
      expect(corners(header(closed))).toEqual([4.5, 4.5, 4.5, 4.5]);
      expect(corners(header(down))).toEqual([4.5, 4.5, 0, 0]);
      expect(corners(content(down))).toEqual([0, 0, 4.5, 4.5]);
      expect(corners(header(up))).toEqual([0, 0, 4.5, 4.5]);
      expect(corners(content(up))).toEqual([4.5, 4.5, 0, 0]);
    });

    it('aligns the content: centred by default, left, right or stretched', async () => {
      const make = (a: string) =>
        `<win-expander expanded style="width: 300px" ${a} header="H"><div class="c">abc</div></win-expander>`;
      const root = await fixture(
        `<div>${make('')}${['left', 'right', 'stretch'].map((a) => make(`horizontal-content-alignment="${a}"`)).join('')}</div>`,
      );
      await wait(50);
      const [center, left, right, stretch] = [...root.querySelectorAll('win-expander')].map((x) => rel(x, x.querySelector('.c')!));
      expect(Math.abs(center.x - center.right)).toBeLessThanOrEqual(1.01);
      expect(left.x).toBe(17);
      expect(right.right).toBeCloseTo(17, 3);
      expect(stretch.w).toBeCloseTo(266, 3);
    });

    it('takes a custom content padding', async () => {
      const el = await fixture<WinExpander>(simple('expanded style="--win-expander-content-padding: 0"'));
      expect(getComputedStyle(content(el)).paddingLeft).toBe('0px');
      expect(content(el).getBoundingClientRect().height).toBe(48);
    });
  });

  describe('colors', () => {
    for (const theme of ['light', 'dark'] as const) {
      it(`uses the card colors (${theme})`, async () => {
        const el = await fixture<WinExpander>(simple('expanded'), theme);
        const h = getComputedStyle(header(el));
        const c = getComputedStyle(content(el));
        expect(rgba(h.backgroundColor)).toEqual(rgba(tokenValue(el, '--win-card-background-fill-color-default')));
        expect(rgba(c.backgroundColor)).toEqual(rgba(tokenValue(el, '--win-card-background-fill-color-secondary')));
        expect(rgba(h.borderTopColor)).toEqual(rgba(tokenValue(el, '--win-card-stroke-color-default')));
        expect(rgba(h.color)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-primary', 'color')));
        expect(h.backgroundClip).toBe('padding-box');
      });
    }

    it('colors only the chevron box on hover and press', async () => {
      const el = await fixture<WinExpander>(simple());
      const box = part(el, 'chevron');
      const bg = () => rgba(getComputedStyle(box).backgroundColor);
      const rest = rgba(getComputedStyle(header(el)).backgroundColor);
      expect(bg()[3]).toBe(0);
      await userEvent.hover(header(el));
      expect(bg()).toEqual(rgba(tokenValue(el, '--win-subtle-fill-color-secondary')));
      expect(rgba(getComputedStyle(header(el)).backgroundColor)).toEqual(rest);
      header(el).focus();
      await userEvent.keyboard('{ >}');
      await settle();
      expect(bg()).toEqual(rgba(tokenValue(el, '--win-subtle-fill-color-tertiary')));
      await userEvent.keyboard('{/ }');
      await userEvent.unhover(header(el));
    });
  });

  describe('toggling', () => {
    it('opens and closes on a click on the header', async () => {
      const el = await fixture<WinExpander>(simple());
      await userEvent.click(header(el));
      await settle();
      expect(el.expanded).toBe(true);
      expect(el.hasAttribute('expanded')).toBe(true);
      expect(shown(el)).toBe(true);
      await userEvent.click(header(el));
      await settle();
      expect(el.expanded).toBe(false);
      await finish(el);
      expect(shown(el)).toBe(false);
    });

    it('looks pressed while the pointer is down on it, but not when dragged off', async () => {
      const el = await fixture<WinExpander>(simple());
      const fire = (target: EventTarget, type: string) =>
        target.dispatchEvent(new PointerEvent(type, { pointerId: 7, button: 0, bubbles: type !== 'pointerenter' && type !== 'pointerleave', composed: true }));
      const pressed = async () => {
        await settle();
        return header(el).classList.contains('pressed');
      };
      fire(header(el), 'pointerdown');
      expect(await pressed()).toBe(true);
      fire(header(el), 'pointerleave');
      expect(await pressed()).toBe(false);
      fire(header(el), 'pointerenter');
      expect(await pressed()).toBe(true);
      fire(window, 'pointerup');
      expect(await pressed()).toBe(false);
      fire(header(el), 'pointerenter');
      expect(await pressed()).toBe(false);
    });

    it('does not close on a click in the content', async () => {
      const el = await fixture<WinExpander>(simple('expanded'));
      await userEvent.click(content(el));
      expect(el.expanded).toBe(true);
    });

    for (const [name, key] of [['Space', ' '], ['Enter', 'Enter']]) {
      it(`toggles on ${name} when the key is released`, async () => {
        const el = await fixture<WinExpander>(simple());
        el.focus();
        await userEvent.keyboard(`{${key}>}`);
        await settle();
        expect(header(el).classList.contains('pressed')).toBe(true);
        expect(el.expanded).toBe(false);
        await userEvent.keyboard(`{/${key}}`);
        await settle();
        expect(header(el).classList.contains('pressed')).toBe(false);
        expect(el.expanded).toBe(true);
      });
    }

    it('forgets a held key when focus leaves', async () => {
      const el = await fixture<WinExpander>(simple());
      el.focus();
      await userEvent.keyboard('{ >}');
      el.blur();
      await settle();
      expect(header(el).classList.contains('pressed')).toBe(false);
      await userEvent.keyboard('{/ }');
      expect(el.expanded).toBe(false);
    });

    it('fires expanding before the content shows and collapsed after it closes, neither bubbling', async () => {
      const el = await fixture<WinExpander>(simple());
      const log: string[] = [];
      el.addEventListener('expanding', (e) => log.push(`expanding ${shown(el)} ${e.bubbles} ${e.cancelable}`));
      el.addEventListener('collapsed', (e) => log.push(`collapsed ${el.expanded} ${e.bubbles} ${e.cancelable}`));
      el.expanded = true;
      await settle();
      el.expanded = false;
      await settle();
      expect(log).toEqual(['expanding false false false', 'collapsed false false false']);
    });

    it('shows content that an expanding handler adds', async () => {
      const el = await fixture<WinExpander>('<win-expander header="Lazy"></win-expander>');
      el.addEventListener('expanding', () => (el.innerHTML = '<div style="height: 80px">Filled</div>'));
      el.expanded = true;
      await settle();
      await finish(el);
      expect(content(el).getBoundingClientRect().height).toBe(80 + 32 + 1);
    });

    it('fires nothing for its initial state or a change that is undone at once', async () => {
      const el = document.createElement('win-expander');
      let events = 0;
      for (const t of ['expanding', 'collapsed']) el.addEventListener(t, () => events++);
      el.expanded = true;
      const host = await fixture('<div></div>');
      host.append(el);
      await settle();
      expect(content(el).getAnimations()).toHaveLength(0);
      el.expanded = false;
      el.expanded = true;
      await settle();
      expect(events).toBe(0);
    });

    it('lets controls in the header keep their own clicks and keys', async () => {
      const el = await fixture<WinExpander>(`<win-expander style="width: 300px">
        <div slot="header"><span>Wi-Fi</span><button>Action</button><win-toggle-switch aria-label="Wi-Fi"></win-toggle-switch></div>
        Body</win-expander>`);
      const toggle = el.querySelector('win-toggle-switch')!;
      await userEvent.click(toggle);
      await userEvent.click(el.querySelector('button')!);
      expect(toggle.checked).toBe(true);
      expect(el.expanded).toBe(false);
      toggle.focus();
      await userEvent.keyboard(' ');
      expect(toggle.checked).toBe(false);
      expect(el.expanded).toBe(false);
      await userEvent.click(el.querySelector('span')!);
      expect(el.expanded).toBe(true);
    });
  });

  describe('motion', () => {
    it('takes the full height at once and slides the content in over 333ms', async () => {
      const el = await fixture<WinExpander>(simple());
      el.expanded = true;
      await settle();
      const [slide] = content(el).getAnimations();
      expect(slide.effect!.getTiming().duration).toBe(333);
      const h = content(el).offsetHeight;
      expect(el.getBoundingClientRect().height).toBeCloseTo(48 + content(el).offsetHeight, 0);
      const frames = (slide.effect as KeyframeEffect).getKeyframes();
      expect(frames.map((f) => f.transform)).toEqual([`translateY(${-h}px)`, 'translateY(0px)']);
    });

    it('slides out over 167ms, then hides the content', async () => {
      const el = await fixture<WinExpander>(simple('expanded'));
      el.expanded = false;
      await settle();
      const [slide] = content(el).getAnimations();
      expect(slide.effect!.getTiming().duration).toBe(167);
      expect(shown(el)).toBe(true);
      // The header gets its four corners back as the collapse starts.
      expect(corners(header(el))).toEqual([4.5, 4.5, 4.5, 4.5]);
      await finish(el);
      expect(shown(el)).toBe(false);
      expect(content(el).getAnimations()).toHaveLength(0);
      expect(el.getBoundingClientRect().height).toBe(48);
    });

    it('slides the other way when it opens upwards', async () => {
      const el = await fixture<WinExpander>(simple('expand-direction="up"'));
      el.expanded = true;
      await settle();
      const [slide] = content(el).getAnimations();
      const [from] = (slide.effect as KeyframeEffect).getKeyframes();
      expect(from.transform).toBe(`translateY(${content(el).offsetHeight}px)`);
    });

    it('stays open when it is reopened during the collapse', async () => {
      const el = await fixture<WinExpander>(simple('expanded'));
      el.expanded = false;
      await settle();
      el.expanded = true;
      await settle();
      await finish(el);
      await wait(250);
      expect(shown(el)).toBe(true);
      expect(content(el).getAnimations()).toHaveLength(0);
    });

    it('ends an interrupted collapse when it is removed', async () => {
      const el = await fixture<WinExpander>(simple('expanded'));
      const host = el.parentElement!;
      el.expanded = false;
      await settle();
      el.remove();
      host.append(el);
      await settle();
      expect(shown(el)).toBe(false);
    });
  });

  describe('chevron', () => {
    it('points where the content will go: down, then up; the reverse when it opens upwards', async () => {
      const root = await fixture(`<div>${simple()}${simple('expanded')}
        ${simple('expand-direction="up"')}${simple('expanded expand-direction="up"')}</div>`);
      const points = [...root.querySelectorAll('win-expander')].map((x) => rotation(x) === '180deg');
      expect(points).toEqual([false, true, true, false]);
    });

    it('turns over 317ms after a press and over 483ms without one', async () => {
      const el = await fixture<WinExpander>(simple());
      const ms = (a: Animation) => Math.round(Number(a.effect!.getTiming().duration));
      el.expanded = true;
      await settle();
      expect(chevron(el).getAnimations().map(ms)).toEqual([483, 483]);
      await finish(el);
      el.focus();
      await userEvent.keyboard('{ >}');
      await settle();
      expect(chevron(el).getAnimations().map(ms)).toEqual([150]);
      await userEvent.keyboard('{/ }');
      await settle();
      expect(chevron(el).getAnimations().map(ms)).toEqual([317, 317]);
      await finish(el);
      expect(rotation(el)).toBe('none');
    });

    it('moves 0.5 the way it points when pressed and 1.5 past rest as it turns', async () => {
      const el = await fixture('<div>x</div>');
      const offsets = (a: Animation) => (a.effect as KeyframeEffect).getKeyframes().map((f) => String(f.translate).replace(/^0px /, '').replace(/^0px$/, '0'));
      expect(parseFloat(offsets(pressUpDownChevron(el, false)[0])[1])).toBe(-0.5);
      expect(parseFloat(offsets(pressUpDownChevron(el, true)[0])[1])).toBe(0.5);
      expect(offsets(turnUpDownChevron(el, true, true)[0]).map(parseFloat)).toEqual([-0.5, 1.5, 0]);
      expect(offsets(turnUpDownChevron(el, false, true)[0]).map(parseFloat)).toEqual([0.5, -1.5, 0]);
      expect(offsets(turnUpDownChevron(el, true, false)[0]).map(parseFloat)).toEqual([0, -0.5, 1.5, 0]);
      const [, turn] = turnUpDownChevron(el, true, false);
      const at = (turn.effect as KeyframeEffect).getKeyframes().map((f) => Math.round(f.computedOffset * 29));
      expect(at).toEqual([0, 15, 25, 29]);
    });

    it('drops back to rest when a press is released without a toggle', async () => {
      const el = await fixture<WinExpander>(simple());
      el.focus();
      await userEvent.keyboard('{ >}');
      await settle();
      expect(chevron(el).getAnimations()).toHaveLength(1);
      el.blur();
      await wait(100);
      expect(chevron(el).getAnimations()).toHaveLength(0);
      await userEvent.keyboard('{/ }');
    });
  });

  describe('focus and accessibility', () => {
    it('has one tab stop, the header, then the content', async () => {
      const el = await fixture<WinExpander>('<win-expander header="H" expanded><button>In</button></win-expander>');
      el.focus();
      expect(document.activeElement).toBe(el);
      expect(el.shadowRoot!.activeElement).toBe(header(el));
      el.querySelector('button')!.focus();
      expect(document.activeElement).toBe(el.querySelector('button'));
    });

    it('does not take focus for a click on the content', async () => {
      const el = await fixture<WinExpander>(simple('expanded'));
      await userEvent.click(content(el));
      expect(el.shadowRoot!.activeElement).toBe(null);
    });

    it('rings the header on keyboard focus, square at the seam', async () => {
      const el = await fixture<WinExpander>(simple('expanded'));
      await userEvent.tab();
      expect(el.shadowRoot!.activeElement).toBe(header(el));
      const ring = shadow(el, '.ring');
      const s = getComputedStyle(ring);
      expect(s.outlineStyle).toBe('solid');
      expect(ring.getBoundingClientRect()).toEqual(header(el).getBoundingClientRect());
      expect(corners(ring)).toEqual([5, 5, 1, 1]);
    });

    it('moves focus to the header when it closes over the focused control', async () => {
      const el = await fixture<WinExpander>('<win-expander header="H" expanded><button>In</button></win-expander>');
      el.querySelector('button')!.focus();
      el.expanded = false;
      await settle();
      expect(el.shadowRoot!.activeElement).toBe(header(el));
    });

    it('leaves focus on a control in the header when it closes', async () => {
      const el = await fixture<WinExpander>(
        '<win-expander expanded><div slot="header"><button>Act</button></div>Body</win-expander>',
      );
      const button = el.querySelector('button')!;
      button.focus();
      el.expanded = false;
      await settle();
      expect(document.activeElement).toBe(button);
    });

    it('exposes a button with its expanded state, named by the header', async () => {
      const el = await fixture<WinExpander>(simple());
      expect(header(el).getAttribute('aria-expanded')).toBe('false');
      expect(header(el).getAttribute('aria-controls')).toBe(content(el).id);
      if (isChromium) {
        const ax = await axNode(header(el));
        expect([ax.role, ax.name, ax.props.expanded]).toEqual(['button', 'Header', false]);
      }
      el.expanded = true;
      await settle();
      expect(header(el).getAttribute('aria-expanded')).toBe('true');
    });

    it('when disabled: grey text, no focus, no toggling, content inert', async () => {
      const el = await fixture<WinExpander>(simple('expanded disabled'));
      const disabled = rgba(tokenValue(el, '--win-text-fill-color-disabled', 'color'));
      expect(rgba(getComputedStyle(header(el)).color)).toEqual(disabled);
      expect(rgba(getComputedStyle(part(el, 'chevron')).color)).toEqual(disabled);
      header(el).click();
      el.focus();
      expect(el.expanded).toBe(true);
      expect(document.activeElement).not.toBe(el);
      expect(content(el).hasAttribute('inert')).toBe(true);
      expect(header(el).getAttribute('aria-disabled')).toBe('true');
      el.expanded = false;
      await settle();
      expect(el.expanded).toBe(false);
    });
  });
});
