import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinRadioButton, WinRadioGroup } from '../src/index.js';
import { argb, axNode, cleanup, fill, fixture, internals, isChromium, part, rgba, settle, shadow, wait } from './helpers.js';

afterEach(cleanup);

const radios = (root: ParentNode) => [...root.querySelectorAll<WinRadioButton>('win-radio-button')];

describe('win-radio-button', () => {
  it('is a radio with aria-checked', async () => {
    const el = await fixture<WinRadioButton>('<win-radio-button>Option 1</win-radio-button>');
    expect(internals(el).role).toBe('radio');
    expect(internals(el).ariaChecked).toBe('false');
    if (isChromium) {
      const ax = await axNode(el);
      expect(ax.role).toBe('radio');
      expect(ax.name).toBe('Option 1');
    }
  });

  it('matches WinUI metrics: 32px row, 20px ring 6px from the top, 8,6,0,0 padding, min width 120', async () => {
    const el = await fixture<WinRadioButton>('<win-radio-button>Option</win-radio-button>');
    const host = el.getBoundingClientRect();
    const ring = part(el, 'control').getBoundingClientRect();
    expect(host.height).toBe(32);
    expect(host.width).toBeGreaterThanOrEqual(120);
    expect([ring.width, ring.height]).toEqual([20, 20]);
    expect(ring.top - host.top).toBe(6);
    expect(getComputedStyle(part(el, 'label')).padding).toBe('6px 0px 0px 8px');
  });

  it('sets a wrapped label in TextBlock lines (18.62), the first where a single line is', async () => {
    const el = await fixture<WinRadioButton>(
      '<win-radio-button style="width: 220px">A label that is long enough to need three lines of text in the two hundred pixels it has here</win-radio-button>',
    );
    const range = document.createRange();
    range.selectNodeContents(el);
    const tops = [...new Set([...range.getClientRects()].map((r) => Math.round(r.top)))];
    expect(tops.length).toBe(3);
    expect((tops[2] - tops[0]) / 2).toBeLessThan(19.1);
    // Capture app, lab_a_wrapped: 62 high at 2x; the text's height is rounded up to a device pixel.
    const high = 6 + Math.ceil(3 * 18.62 * devicePixelRatio - 0.01) / devicePixelRatio;
    await vi.waitFor(() => expect(el.getBoundingClientRect().height).toBeCloseTo(high, 1));
    const { top } = el.getBoundingClientRect();
    const box = part(el, 'control').getBoundingClientRect();
    expect(box.top - top).toBe(6);
  });

  it('selects on click and Space, fires input/change once, and stays checked when clicked again', async () => {
    const el = await fixture<WinRadioButton>('<win-radio-button>A</win-radio-button>');
    const onChange = vi.fn();
    el.addEventListener('change', onChange);
    el.click();
    expect(el.checked).toBe(true);
    el.click();
    expect(el.checked).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);

    const b = await fixture<WinRadioButton>('<win-radio-button>B</win-radio-button>');
    b.focus();
    await userEvent.keyboard('[Space>]');
    expect(internals(b).states.has('pressed')).toBe(true);
    expect(b.checked).toBe(false);
    await userEvent.keyboard('[/Space]');
    expect(b.checked).toBe(true);
  });

  it('is exclusive with radios of the same name in the same form', async () => {
    const root = await fixture<HTMLDivElement>(`<div>
      <win-radio-button name="c" value="r" checked>Red</win-radio-button>
      <win-radio-button name="c" value="g">Green</win-radio-button>
      <win-radio-button name="other" value="x" checked>Other</win-radio-button>
      <form><win-radio-button name="c" value="f" checked>In a form</win-radio-button></form>
    </div>`);
    const [red, green, other, inForm] = radios(root);
    green.click();
    await settle(root);
    expect([red.checked, green.checked, other.checked, inForm.checked]).toEqual([false, true, true, true]);
    // Programmatic checking clears the others too.
    red.checked = true;
    await settle(root);
    expect([red.checked, green.checked]).toEqual([true, false]);
  });

  it('roves the tab stop to the checked option, and arrows move the selection', async () => {
    const root = await fixture<HTMLDivElement>(`<div>
      <win-radio-button name="s">Small</win-radio-button>
      <win-radio-button name="s" checked>Medium</win-radio-button>
      <win-radio-button name="s" disabled>Large</win-radio-button>
      <win-radio-button name="s">Huge</win-radio-button>
      <win-button>After</win-button>
    </div>`);
    const [small, medium, large, huge] = radios(root);
    const after = root.querySelector('win-button')!;
    expect([small, medium, huge].map((r) => r.tabIndex)).toEqual([-1, 0, -1]);
    expect(large.hasAttribute('tabindex')).toBe(false);

    medium.focus();
    await userEvent.keyboard('{ArrowDown}');
    await settle(root);
    // Skips the disabled option.
    expect(document.activeElement).toBe(huge);
    expect([medium.checked, huge.checked]).toEqual([false, true]);
    expect([small, medium, huge].map((r) => r.tabIndex)).toEqual([-1, -1, 0]);

    await userEvent.keyboard('{ArrowRight}');
    await settle(root);
    expect(document.activeElement).toBe(small); // wraps
    await userEvent.keyboard('{ArrowUp}');
    await settle(root);
    expect(document.activeElement).toBe(huge);

    await userEvent.tab();
    expect(document.activeElement).toBe(after);
    await userEvent.tab({ shift: true });
    expect(document.activeElement).toBe(huge);
  });

  it('makes the first enabled option the tab stop when none is checked', async () => {
    const root = await fixture<HTMLDivElement>(`<div>
      <win-radio-button name="n" disabled>A</win-radio-button>
      <win-radio-button name="n">B</win-radio-button>
      <win-radio-button name="n">C</win-radio-button>
    </div>`);
    const [, b, c] = radios(root);
    expect([b.tabIndex, c.tabIndex]).toEqual([0, -1]);
  });

  it('submits the checked value, validates required, and resets', async () => {
    const form = await fixture<HTMLFormElement>(`<form>
      <win-radio-button name="size" value="s" required>S</win-radio-button>
      <win-radio-button name="size" value="m">M</win-radio-button>
    </form>`);
    const [s, m] = radios(form);
    expect(form.checkValidity()).toBe(false);
    expect(m.validity.valueMissing).toBe(true);
    m.click();
    await settle(form);
    expect(form.checkValidity()).toBe(true);
    expect([...new FormData(form)]).toEqual([['size', 'm']]);
    form.reset();
    await settle(form);
    expect([s.checked, m.checked]).toEqual([false, false]);
    expect(form.checkValidity()).toBe(false);
  });

  describe('what a group starts with', () => {
    const options = '<win-radio-button name="r" value="a">A</win-radio-button><win-radio-button name="r" value="b">B</win-radio-button>';
    const group = (root: Element) => root.querySelector('win-radio-group')!;

    it('is its value or selected-index attribute, and a reset returns to it', async () => {
      for (const attribute of ['value="b"', 'selected-index="1"']) {
        const form = await fixture<HTMLFormElement>(`<form><win-radio-group ${attribute}>${options}</win-radio-group></form>`);
        expect(group(form).value).toBe('b');
        radios(form)[0].click();
        await settle(form);
        expect(group(form).value).toBe('a');
        form.reset();
        await settle(form);
        expect(group(form).value).toBe('b');
        group(form).setAttribute('value', 'a');
        expect(group(form).value).toBe('a');
      }
    });

    it('is a checked option before an attribute', async () => {
      const root = await fixture(`<div><win-radio-group value="b">${options.replace('"a"', '"a" checked')}</win-radio-group></div>`);
      expect(group(root).value).toBe('a');
    });

    it('waits for options that come later, unless one is chosen first', async () => {
      const root = await fixture('<div><win-radio-group></win-radio-group><win-radio-group></win-radio-group></div>');
      const [one, two] = root.querySelectorAll('win-radio-group');
      one.value = 'b';
      two.value = 'c';
      for (const g of [one, two]) g.innerHTML = options;
      await settle(root);
      expect([one.value, two.value]).toEqual(['b', null]);
      two.options[0].click();
      two.insertAdjacentHTML('beforeend', '<win-radio-button name="r" value="c">C</win-radio-button>');
      await settle(root);
      expect(two.value).toBe('a');
    });
  });

  describe('colors', () => {
    it('unchecked ring: ControlAltFillColorSecondary under a ControlStrongStrokeColorDefault stroke', async () => {
      const light = await fixture<WinRadioButton>('<win-radio-button>L</win-radio-button>', 'light');
      const dark = await fixture<WinRadioButton>('<win-radio-button>D</win-radio-button>', 'dark');
      expect(fill(part(light, 'control'))).toEqual(argb('#06000000'));
      expect(fill(part(dark, 'control'))).toEqual(argb('#19000000'));
      expect(rgba(getComputedStyle(part(light, 'control')).borderTopColor)).toEqual(argb('#72000000'));
      expect(rgba(getComputedStyle(part(dark, 'control')).borderTopColor)).toEqual(argb('#8BFFFFFF'));
      expect(getComputedStyle(part(light, 'dot')).opacity).toBe('0');
    });

    it('checked: accent ring and a 12px TextOnAccentFillColorPrimary dot with a darker bottom edge', async () => {
      const light = await fixture<WinRadioButton>('<win-radio-button checked>L</win-radio-button>', 'light');
      const dark = await fixture<WinRadioButton>('<win-radio-button checked>D</win-radio-button>', 'dark');
      expect(fill(part(light, 'control'))).toEqual(argb('#FF0067C0'));
      expect(rgba(getComputedStyle(part(light, 'control')).borderTopColor)).toEqual(argb('#FF0067C0'));
      expect(fill(part(dark, 'control'))).toEqual(argb('#FF4CC2FF'));
      const dot = part(light, 'dot');
      const s = getComputedStyle(dot);
      expect(s.opacity).toBe('1');
      expect(dot.getBoundingClientRect().width).toBe(12);
      expect(fill(dot)).toEqual(argb('#FFFFFFFF'));
      expect(fill(part(dark, 'dot'))).toEqual(argb('#FF000000'));
      expect(rgba(s.borderBottomColor)).toEqual(argb('#66000000'));
      expect(rgba(s.borderTopColor)).toEqual(argb('#14FFFFFF'));
      // Centered: (20 - 12) / 2 from the ring's outer edge.
      expect(dot.getBoundingClientRect().left - part(light, 'control').getBoundingClientRect().left).toBe(4);
    });

    it('hover grows the dot to 14px', async () => {
      const el = await fixture<WinRadioButton>('<win-radio-button checked>H</win-radio-button>', 'light');
      await userEvent.hover(el);
      await wait(400);
      expect(part(el, 'dot').getBoundingClientRect().width).toBe(14);
      expect(fill(part(el, 'control'))).toEqual(argb('#E60067C0'));
      await userEvent.unhover(el);
      await wait(50);
      expect(part(el, 'dot').getBoundingClientRect().width).toBe(12);
    });

    it('pressing an unchecked option shows the pressed dot growing to 10px', async () => {
      const el = await fixture<WinRadioButton>('<win-radio-button>P</win-radio-button>', 'light');
      el.focus();
      await userEvent.keyboard('[Space>]');
      await wait(300);
      const pressed = shadow(el, '.pressed-dot');
      expect(getComputedStyle(pressed).opacity).toBe('1');
      expect(pressed.getBoundingClientRect().width).toBe(10);
      expect(fill(part(el, 'control'))).toEqual(argb('#18000000'));
      expect(rgba(getComputedStyle(part(el, 'control')).borderTopColor)).toEqual(argb('#37000000'));
      await userEvent.keyboard('[/Space]');
      expect(el.checked).toBe(true);
    });

    it('disabled: ControlStrongStrokeColorDisabled ring, TextFillColorDisabled label', async () => {
      const el = await fixture<WinRadioButton>('<win-radio-button disabled>Off</win-radio-button>', 'light');
      expect(rgba(getComputedStyle(part(el, 'control')).borderTopColor)).toEqual(argb('#37000000'));
      expect(rgba(getComputedStyle(part(el, 'base')).color)).toEqual(argb('#5C000000'));
    });
  });
});

describe('win-radio-group', () => {
  it('is a labelled radiogroup whose options are exclusive without names', async () => {
    const group = await fixture<WinRadioGroup>(`<win-radio-group header="Options">
      <win-radio-button value="1" checked>One</win-radio-button>
      <win-radio-button value="2">Two</win-radio-button>
    </win-radio-group>`);
    expect(internals(group).role).toBe('radiogroup');
    expect(internals(group).ariaLabel).toBe('Options');
    if (isChromium) {
      const ax = await axNode(group);
      expect(ax.role).toBe('radiogroup');
      expect(ax.name).toBe('Options');
    }
    const [one, two] = radios(group);
    two.click();
    await settle(group);
    expect([one.checked, two.checked]).toEqual([false, true]);
    expect(group.value).toBe('2');
    expect(group.selectedIndex).toBe(1);
    group.value = '1';
    await settle(group);
    expect([one.checked, two.checked]).toEqual([true, false]);
  });

  it('lays options out like ColumnMajorUniformToLargestGridLayout: header 19+8 as 20+7, row gap 8, column gap 7', async () => {
    const group = await fixture<WinRadioGroup>(`<win-radio-group header="Border">
      <win-radio-button>Green</win-radio-button>
      <win-radio-button>Yellow, a much longer label</win-radio-button>
      <win-radio-button>White</win-radio-button>
    </win-radio-group>`);
    const [a, b, c] = radios(group).map((r) => r.getBoundingClientRect());
    const header = part(group, 'header').getBoundingClientRect();
    expect(header.height).toBe(20);
    expect(a.top - header.top).toBe(27);
    expect(b.top - a.bottom).toBe(8);
    expect(c.top - b.bottom).toBe(8);

    group.maxColumns = 3;
    await settle(group);
    const [x, y, z] = radios(group).map((r) => r.getBoundingClientRect());
    expect([x.top, y.top, z.top]).toEqual([x.top, x.top, x.top]);
    // Uniform to the largest: every column is as wide as the widest option (sub-pixel widths).
    expect(x.width).toBeCloseTo(y.width, 1);
    expect(z.width).toBeCloseTo(y.width, 1);
    expect(y.left - x.right).toBeCloseTo(7, 1);
  });

  it('has the new value in a change handler, and as soon as it is set', async () => {
    const group = await fixture<WinRadioGroup>(`<win-radio-group>
      <win-radio-button value="a" checked>A</win-radio-button><win-radio-button value="b">B</win-radio-button>
    </win-radio-group>`);
    const seen: unknown[] = [];
    for (const type of ['input', 'change']) group.addEventListener(type, () => seen.push(type, group.value, group.selectedIndex));
    await userEvent.click(radios(group)[1]);
    expect(seen).toEqual(['input', 'b', 1, 'change', 'b', 1]);
    group.value = 'a';
    expect([group.value, group.selectedIndex]).toEqual(['a', 0]);
    group.selectedIndex = 1;
    expect(group.value).toBe('b');
    group.value = null;
    expect(group.selectedIndex).toBe(-1);
  });

  it('fills columns top to bottom', async () => {
    const group = await fixture<WinRadioGroup>(`<win-radio-group max-columns="2">
      <win-radio-button>1</win-radio-button><win-radio-button>2</win-radio-button><win-radio-button>3</win-radio-button>
    </win-radio-group>`);
    const [one, two, three] = radios(group).map((r) => r.getBoundingClientRect());
    expect(two.left).toBe(one.left);
    expect(two.top).toBeGreaterThan(one.top);
    expect(three.left).toBeGreaterThan(one.left);
    expect(three.top).toBe(one.top);
    expect(part(group, 'header').hidden).toBe(true);
  });
});
