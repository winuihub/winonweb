import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinSettingsCard } from '../src/index.js';
import { axNode, cleanup, fill, fixture, isChromium, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

afterEach(cleanup);

const rel = (el: Element, child: Element) => {
  const a = el.getBoundingClientRect();
  const b = child.getBoundingClientRect();
  return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height, right: a.right - b.right };
};
const surface = (el: Element) => shadow(el, '.surface');
const height = (el: Element) => el.getBoundingClientRect().height;
const shown = (el: Element, name: string) => part(el, name).getBoundingClientRect().width > 0;

const card = (attrs = '', body = '', width = 800) =>
  `<win-settings-card style="width: ${width}px" ${attrs}>${body}</win-settings-card>`;
const FULL = 'header="Header" description="Description" icon="&#xE799;"';

/** A card once its sizes are rounded. */
async function make(attrs = '', body = '', width = 800): Promise<WinSettingsCard> {
  const el = await fixture<WinSettingsCard>(card(attrs, body, width));
  await settle();
  await wait(60);
  return el;
}

function count(el: Element): () => number {
  let n = 0;
  el.addEventListener('invoked', () => n++);
  return () => n;
}

describe('win-settings-card', () => {
  describe('layout', () => {
    it('places icon, header, description and content as the toolkit does', async () => {
      const el = await make(FULL, '<win-button>Go</win-button>');
      const icon = rel(el, part(el, 'header-icon'));
      expect([icon.x, icon.w, icon.h]).toEqual([19, 20, 20]); // border 1 + padding 16 + margin 2
      expect(rel(el, part(el, 'header')).x).toBe(59); // margin 20
      expect(rel(el, part(el, 'description')).x).toBe(59);
      expect(rel(el, el.querySelector('win-button')!).right).toBeCloseTo(17, 2);
      expect(height(el)).toBeGreaterThanOrEqual(68.5);
      expect(height(el)).toBeLessThanOrEqual(69);
    });

    it('is 68 tall at least, and starts its header at the padding without an icon', async () => {
      const el = await make('header="Header"');
      expect(height(el)).toBe(68);
      expect(rel(el, part(el, 'header')).x).toBe(17);
      expect(shown(el, 'header-icon')).toBe(false);
      expect(shown(el, 'description')).toBe(false);
    });

    it('wraps the content under the header below 476, and drops the icon below 286', async () => {
      const el = await make(FULL, '<win-button>Go</win-button>', 476);
      const content = el.querySelector('win-button')!;
      const at = async (width: number) => {
        el.style.width = `${width}px`;
        await wait(60);
        return { under: rel(el, content).y > rel(el, part(el, 'description')).y, x: rel(el, content).x, icon: shown(el, 'header-icon') };
      };
      expect((await at(476)).under).toBe(false);
      expect(await at(475)).toEqual({ under: true, x: 59, icon: true });
      expect(await at(286)).toEqual({ under: true, x: 59, icon: true });
      expect(await at(285)).toEqual({ under: true, x: 17, icon: false });
    });

    it('has 8 between the text and wrapped content', async () => {
      const el = await make(FULL, '<win-button>Go</win-button>', 400);
      const text = rel(el, part(el, 'description'));
      // The text is drawn half a pixel lower than it is laid out.
      expect(rel(el, el.querySelector('win-button')!).y - text.y - text.h).toBeCloseTo(7.5, 1);
    });

    it('shows the content alone with content-alignment="left"', async () => {
      const el = await make(`${FULL} content-alignment="left"`, '<win-checkbox>Check</win-checkbox>');
      expect(rel(el, el.querySelector('win-checkbox')!).x).toBe(17);
      expect(shown(el, 'header')).toBe(false);
      expect(shown(el, 'header-icon')).toBe(false);
    });

    it('puts the content under the header with "vertical", aligned on its own', async () => {
      const el = await make(`${FULL} content-alignment="vertical"`, '<win-button>Go</win-button>');
      const button = el.querySelector('win-button')!;
      const text = rel(el, part(el, 'description'));
      expect(rel(el, button).y).toBeGreaterThan(text.y + text.h);
      expect(rel(el, button).right).toBeCloseTo(17, 2);
      el.horizontalContentAlignment = 'left';
      await settle();
      expect(rel(el, button).x).toBe(59);
      el.horizontalContentAlignment = 'center';
      await settle();
      expect(rel(el, button).x - 59).toBeCloseTo(rel(el, button).right - 17, 1);
      el.horizontalContentAlignment = 'stretch';
      await settle();
      expect(rel(el, button).x).toBe(59);
      expect(rel(el, button).right).toBe(17);
    });

    it('gives controls without a width the 120 of the toolkit', async () => {
      for (const tag of ['win-slider', 'win-text-box', 'win-password-box', 'win-combo-box']) {
        const el = await make('header="H"', `<${tag}></${tag}>`);
        expect(el.querySelector(tag)!.getBoundingClientRect().width, tag).toBe(120);
      }
      const el = await make('header="H"', '<win-text-box style="width: 200px"></win-text-box>');
      expect(el.querySelector('win-text-box')!.getBoundingClientRect().width).toBe(200);
    });

    it('makes a toggle switch compact, with its text before the track', async () => {
      const el = await make('header="H"', '<win-toggle-switch></win-toggle-switch>');
      const toggle = el.querySelector('win-toggle-switch')!;
      const track = rel(toggle, part(toggle, 'track'));
      expect(toggle.getBoundingClientRect().height).toBe(36);
      expect(toggle.getBoundingClientRect().width).toBeLessThan(90);
      expect([track.y, track.w, track.h]).toEqual([8, 40, 20]);
      expect(rel(el, part(toggle, 'track')).right).toBeCloseTo(17, 2);
      expect(track.x - rel(toggle, part(toggle, 'content')).w).toBeCloseTo(12, 2);
      const knob = () => rel(part(toggle, 'track'), part(toggle, 'thumb'));
      expect(knob().x).toBeCloseTo(3, 2);
      toggle.checked = true;
      await settle();
      for (const a of part(toggle, 'thumb').getAnimations()) a.finish();
      expect(knob().right).toBeCloseTo(3, 2);
      // Only in a card.
      const plain = await fixture('<win-toggle-switch></win-toggle-switch>');
      expect(plain.getBoundingClientRect().width).toBe(154);
    });

    it('mirrors in right-to-left text', async () => {
      const root = await fixture(`<div dir="rtl">${card(`${FULL} click-enabled`, '<win-button>Go</win-button>')}</div>`);
      await wait(60);
      const el = root.querySelector('win-settings-card')!;
      expect(rel(el, part(el, 'header-icon')).right).toBe(19);
      expect(rel(el, part(el, 'action-icon')).x).toBe(17);
      expect(getComputedStyle(part(el, 'action-icon')).scale).toBe('-1 1');
    });
  });

  describe('colors', () => {
    for (const theme of ['light', 'dark'] as const) {
      it(`uses the card colors at rest (${theme})`, async () => {
        const el = await fixture<WinSettingsCard>(card(FULL), theme);
        expect(fill(part(el, 'base'))).toEqual(rgba(tokenValue(el, '--win-card-background-fill-color-default')));
        expect(rgba(getComputedStyle(part(el, 'base')).borderTopColor)).toEqual(rgba(tokenValue(el, '--win-card-stroke-color-default')));
        expect(rgba(getComputedStyle(part(el, 'header')).color)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-primary', 'color')));
        expect(rgba(getComputedStyle(part(el, 'description')).color)).toEqual(
          rgba(tokenValue(el, '--win-text-fill-color-secondary', 'color')),
        );
      });
    }

    it('reacts to the pointer only when it can be clicked', async () => {
      const el = await make(FULL);
      const base = part(el, 'base');
      base.style.transition = 'none';
      const rest = fill(base);
      await userEvent.hover(base);
      expect(fill(base)).toEqual(rest);
      el.clickEnabled = true;
      await settle();
      expect(fill(base)).toEqual(rgba(tokenValue(el, '--win-control-fill-color-secondary')));
      el.focus();
      await userEvent.keyboard('{ >}');
      await settle();
      expect(fill(base)).toEqual(rgba(tokenValue(el, '--win-control-fill-color-tertiary')));
      expect(rgba(getComputedStyle(part(el, 'header')).color)).toEqual(rgba(tokenValue(el, '--win-text-fill-color-secondary', 'color')));
      await userEvent.keyboard('{/ }');
      await userEvent.unhover(base);
    });

    it('greys its text when disabled, and blocks its content', async () => {
      const el = await make(`${FULL} disabled`, '<button>Go</button>');
      const grey = rgba(tokenValue(el, '--win-text-fill-color-disabled', 'color'));
      for (const name of ['header', 'description', 'header-icon'])
        expect(rgba(getComputedStyle(part(el, name)).color), name).toEqual(grey);
      expect(part(el, 'content').hasAttribute('inert')).toBe(true);
    });
  });

  describe('clicking', () => {
    it('fires invoked for a click anywhere on it, and takes focus', async () => {
      const el = await make(`${FULL} click-enabled`);
      const invoked = count(el);
      await userEvent.click(part(el, 'header'));
      expect(invoked()).toBe(1);
      expect(el.shadowRoot!.activeElement).toBe(surface(el));
      let bubbled = false;
      el.parentElement!.addEventListener('invoked', () => (bubbled = true));
      await userEvent.click(part(el, 'description'));
      expect(invoked()).toBe(2);
      expect(bubbled).toBe(false);
    });

    for (const [name, key] of [['Space', ' '], ['Enter', 'Enter']]) {
      it(`fires it on ${name} when the key is released`, async () => {
        const el = await make(`${FULL} click-enabled`);
        const invoked = count(el);
        el.focus();
        await userEvent.keyboard(`{${key}>}`);
        expect(invoked()).toBe(0);
        await userEvent.keyboard(`{/${key}}`);
        expect(invoked()).toBe(1);
      });
    }

    it('leaves the clicks and keys of its content alone', async () => {
      const el = await make(`${FULL} click-enabled`, '<button>Go</button>');
      const invoked = count(el);
      const button = el.querySelector('button')!;
      await userEvent.click(button);
      button.focus();
      await userEvent.keyboard(' ');
      expect(invoked()).toBe(0);
      expect(document.activeElement).toBe(button);
    });

    it('is nothing to click or focus without click-enabled, or when disabled', async () => {
      const el = await make(FULL);
      const invoked = count(el);
      await userEvent.click(part(el, 'header'));
      expect(el.shadowRoot!.querySelector('.surface')).toBe(null);
      expect(shown(el, 'content')).toBe(false);
      el.clickEnabled = true;
      el.disabled = true;
      await settle();
      part(el, 'header').click();
      el.focus();
      expect(invoked()).toBe(0);
      expect(document.activeElement).not.toBe(el);
      expect(surface(el).getAttribute('aria-disabled')).toBe('true');
    });

    it('shows a chevron, another icon or none', async () => {
      const el = await make(`${FULL} click-enabled`);
      const action = rel(el, part(el, 'action-icon'));
      expect([action.w, action.h, action.right]).toEqual([13, 13, 17]);
      expect(part(el, 'action-icon').textContent!.trim()).toBe('\uE974');
      el.actionIcon = '\uE8A7';
      await settle();
      expect(part(el, 'action-icon').textContent!.trim()).toBe('\uE8A7');
      el.actionIconVisible = false;
      await settle();
      expect(el.hasAttribute('no-action-icon')).toBe(true);
      expect(el.shadowRoot!.querySelector('.action')).toBe(null);
    });
  });

  describe('focus and accessibility', () => {
    it('rings the card on keyboard focus', async () => {
      const root = await fixture(`<div><input>${card(`${FULL} click-enabled`)}</div>`);
      await wait(60);
      const el = root.querySelector('win-settings-card')!;
      root.querySelector('input')!.focus();
      await userEvent.tab();
      expect(el.shadowRoot!.activeElement).toBe(surface(el));
      expect(getComputedStyle(surface(el)).outlineStyle).toBe('solid');
      expect(surface(el).getBoundingClientRect()).toEqual(el.getBoundingClientRect());
      expect(getComputedStyle(surface(el)).borderTopLeftRadius).toBe('5px');
    });

    it('is a button named by the header and described by the description when clickable', async () => {
      const el = await make(`${FULL} click-enabled`);
      expect(surface(el).getAttribute('role')).toBe('button');
      if (isChromium) {
        const ax = await axNode(surface(el));
        expect([ax.role, ax.name]).toEqual(['button', 'Header']);
      }
    });

    it('is a group named by the header when it is not', async () => {
      const el = await make(FULL);
      const box = shadow(el, '.fit');
      expect(box.getAttribute('role')).toBe('group');
      expect(box.getAttribute('aria-labelledby')).toBe(part(el, 'header').id);
    });

    it('names a control that has no name after the header', async () => {
      const el = await make('header="Volume"', '<win-slider></win-slider><win-text-box header="Own"></win-text-box><win-button>Go</win-button>');
      const slider = el.querySelector('win-slider')!;
      expect(slider.getAttribute('aria-label')).toBe('Volume');
      expect(el.querySelector('win-text-box')!.hasAttribute('aria-label')).toBe(false);
      expect(el.querySelector('win-button')!.hasAttribute('aria-label')).toBe(false);
      el.header = 'Sound';
      await settle();
      expect(slider.getAttribute('aria-label')).toBe('Sound');
      slider.remove();
      await settle();
      expect(slider.hasAttribute('aria-label')).toBe(false);
      slider.setAttribute('aria-label', 'Mine');
      el.append(slider);
      await settle();
      expect(slider.getAttribute('aria-label')).toBe('Mine');
    });

    it('takes rich content in its slots', async () => {
      const el = await make(
        'header="No" description="No"',
        '<b slot="header">Rich</b><win-hyperlink-button slot="description">Learn more</win-hyperlink-button><svg slot="icon" width="20" height="20"></svg>',
      );
      expect(shown(el, 'header-icon')).toBe(true);
      const link = el.querySelector('win-hyperlink-button')!;
      expect(rel(el, link).x).toBe(59);
      expect(getComputedStyle(part(link, 'base')).fontSize).toBe('12px');
      expect(getComputedStyle(part(link, 'base')).fontWeight).toBe('600');
      expect(link.getBoundingClientRect().height).toBeLessThan(19);
    });
  });
});
