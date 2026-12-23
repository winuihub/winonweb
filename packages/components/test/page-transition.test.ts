import { pageTransition, type PageTransition } from '@winonweb/tokens/motion';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fixture, wait } from './helpers.js';

afterEach(cleanup);

const make = () => fixture('<main style="width: 200px; height: 100px">Old</main>');
/** What shows of the page, with its animations held at a time. */
const at = (el: Element, ms: number) => {
  for (const a of el.getAnimations()) {
    a.pause();
    a.currentTime = ms;
  }
  const { translate, scale, opacity } = getComputedStyle(el);
  const [x = 0, y = 0] = translate === 'none' ? [] : translate.split(' ').map(parseFloat);
  return { x: Math.round(x), y: Math.round(y), scale: scale === 'none' ? 1 : Number(scale), opacity: Number(Number(opacity).toFixed(2)) };
};
const finish = async (el: Element) => {
  for (const a of el.getAnimations()) a.finish();
  await wait(0);
  await wait(0);
};
const REST = { x: 0, y: 0, scale: 1, opacity: 1 };

/** The old page at the end of its way, and the new one at its start: [out, ms, in, ms]. */
const CASES: [PageTransition, boolean, object, number, object, number][] = [
  ['entrance', false, { opacity: 0 }, 150, { y: 140 }, 300],
  ['entrance', true, { y: 140 }, 150, { opacity: 0 }, 300],
  ['drill-in', false, { scale: 1.04, opacity: 0 }, 100, { scale: 0.94, opacity: 0 }, 783],
  ['drill-in', true, { scale: 0.96, opacity: 0 }, 100, { scale: 1.06, opacity: 0 }, 333],
  ['from-right', false, { x: -150 }, 150, { x: 200 }, 300],
  ['from-right', true, { x: 200 }, 150, { x: -150 }, 300],
  ['from-left', false, { x: 150 }, 150, { x: -200 }, 300],
  ['from-left', true, { x: -200 }, 150, { x: 150 }, 300],
  ['from-bottom', false, {}, 250, { y: 200 }, 350],
];

/** The transitions of @winonweb/tokens, which need a browser. */
describe('@winonweb/tokens/motion', () => {
  for (const [transition, back, gone, out, start, duration] of CASES)
    it(`${transition}${back ? ', back' : ''}`, async () => {
      const el = await make();
      const done = pageTransition(el, () => (el.textContent = 'New'), { transition, back });
      expect(at(el, 0)).toEqual(REST);
      expect(at(el, out)).toEqual({ ...REST, ...gone });
      expect(Math.max(...el.getAnimations().map((a) => Number(a.effect!.getTiming().duration)))).toBe(out);
      expect(el.textContent).toBe('Old');
      await finish(el);
      expect(el.textContent).toBe('New');
      expect(at(el, 0)).toEqual({ ...REST, ...start });
      expect(Math.max(...el.getAnimations().map((a) => Number(a.effect!.getTiming().duration)))).toBe(duration);
      expect(at(el, duration)).toEqual(REST);
      await finish(el);
      await done;
      expect(el.getAnimations()).toEqual([]);
    });

  it('from-bottom, back: the page starts to leave, and the one below it is there', async () => {
    const el = await make();
    const done = pageTransition(el, () => (el.textContent = 'New'), { transition: 'from-bottom', back: true });
    expect(at(el, 250)).toEqual({ ...REST, y: 6 });
    await finish(el);
    await done;
    expect([el.textContent, at(el, 0)]).toEqual(['New', REST]);
  });

  it('shows nothing until the new page is there', async () => {
    const el = await make();
    let ready!: () => void;
    const done = pageTransition(el, () => new Promise<void>((resolve) => (ready = resolve)));
    await finish(el);
    expect(getComputedStyle(el).opacity).toBe('0');
    ready();
    await wait(0);
    await wait(0);
    expect(at(el, 0)).toEqual({ ...REST, y: 140 });
    await finish(el);
    await done;
  });

  it('gives way to another one, and makes every change in order', async () => {
    const el = await make();
    const seen: string[] = [];
    const first = pageTransition(el, () => seen.push('one'));
    const second = pageTransition(el, () => seen.push('two'));
    await first;
    await wait(0);
    expect(seen).toEqual(['one', 'two']);
    // The old page had begun to leave: it does not come back to leave again.
    expect(at(el, 0)).toEqual({ ...REST, y: 140 });
    const third = pageTransition(el, () => seen.push('three'), { transition: 'none' });
    await Promise.all([second, third]);
    expect(seen).toEqual(['one', 'two', 'three']);
    expect(el.getAnimations()).toEqual([]);
  });

  it('shows the page again when the change fails', async () => {
    const el = await make();
    const done = pageTransition(el, () => Promise.reject(new Error('no page')));
    const failed = expect(done).rejects.toThrow('no page');
    await finish(el);
    await failed;
    expect(at(el, 0)).toEqual(REST);
  });

  it('only makes the change with `none`', async () => {
    const el = await make();
    const done = pageTransition(el, () => (el.textContent = 'New'), { transition: 'none' });
    expect([el.textContent, el.getAnimations()]).toEqual(['New', []]);
    await done;
  });
});
