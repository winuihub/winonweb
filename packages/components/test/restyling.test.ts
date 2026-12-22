import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { cleanup, fixture, internals, part, rgba, settle, shadow, tokenValue, wait } from './helpers.js';

afterEach(cleanup);

const RED = [255, 0, 0, 1];
const LIME = [0, 255, 0, 1];
const BLUE = [0, 0, 255, 1];

/** Colors by the names of WinUI's resources, for `style`. */
const names = (brushes: Record<string, string>) =>
  Object.entries(brushes)
    .map(([name, color]) => `--win-${name}: ${color}`)
    .join('; ');
const three = (control: string, state = '') =>
  names({
    [`${control}-background${state}`]: '#f00',
    [`${control}-foreground${state}`]: '#0f0',
    [`${control}-border-brush${state}`]: '#00f',
  });

/** Without the fade of the fill. */
const still = '--win-duration-faster: 0ms;';

function paint(el: Element) {
  const s = getComputedStyle(el);
  return { background: rgba(s.backgroundColor), text: rgba(s.color), border: rgba(s.borderTopColor), bottom: rgba(s.borderBottomColor) };
}
const ALL = { background: RED, text: LIME, border: BLUE, bottom: BLUE };

/** A control's look as it is without any of the names. */
async function plain(markup: string, name = 'base') {
  return paint(part(await fixture(markup), name));
}

describe('restyling by the names of WinUI', () => {
  it.each([
    ['win-button', 'button', ''],
    ['win-button', 'accent-button', 'appearance="accent"'],
    ['win-button', 'subtle-button', 'appearance="subtle"'],
    ['win-toggle-button', 'toggle-button', ''],
    ['win-hyperlink-button', 'hyperlink-button', ''],
    ['win-drop-down-button', 'button', ''],
  ])('%s: every state of %s has brushes of its own', async (tag, control, attributes) => {
    const markup = (style: string, more = '') => `<${tag} ${attributes} ${more} style="${still} ${style}">Text</${tag}>`;
    const rest = await plain(markup(''));

    const el = await fixture(markup(three(control)));
    const base = part(el, 'base');
    expect(paint(base)).toEqual(ALL);
    // As in WinUI, the color at rest is not that of the other states.
    internals(el).states.add('pressed');
    expect(paint(base).background).not.toEqual(RED);
    expect(paint(base).text).not.toEqual(LIME);
    expect(paint(base).border).not.toEqual(BLUE);

    const pressed = await fixture(markup(three(control, '-pressed')));
    expect(paint(part(pressed, 'base'))).toEqual(rest);
    internals(pressed).states.add('pressed');
    expect(paint(part(pressed, 'base'))).toEqual(ALL);

    const disabled = await fixture(markup(three(control, '-disabled'), 'disabled'));
    expect(paint(part(disabled, 'base'))).toEqual(ALL);

    const over = await fixture(markup(three(control, '-pointer-over')));
    expect(paint(part(over, 'base'))).toEqual(rest);
    await userEvent.hover(over);
    expect(paint(part(over, 'base'))).toEqual(ALL);
    await userEvent.unhover(over);
  });

  it.each([
    ['checked', 'checked'],
    ['indeterminate', 'indeterminate'],
  ])('win-toggle-button: its %s states', async (attribute, state) => {
    for (const [suffix, more] of [['', ''], ['-disabled', 'disabled']] as const) {
      const el = await fixture(`<win-toggle-button ${attribute} ${more} style="${still} ${three('toggle-button', `-${state}${suffix}`)}">T</win-toggle-button>`);
      expect(paint(part(el, 'base'))).toEqual(ALL);
    }
    const el = await fixture(`<win-toggle-button ${attribute} style="${still} ${three('toggle-button', `-${state}-pressed`)}">T</win-toggle-button>`);
    internals(el).states.add('pressed');
    expect(paint(part(el, 'base'))).toEqual(ALL);
  });

  it('one name for a part of the page reaches all controls in it, and no others', async () => {
    const page = await fixture(`<div>
      <section style="--win-button-background: #f00"><win-button>In</win-button><win-toggle-button>In</win-toggle-button></section>
      <win-button>Out</win-button>
    </div>`);
    const [inside, outside] = [...page.querySelectorAll('win-button')].map((b) => paint(part(b, 'base')).background);
    expect(inside).toEqual(RED);
    expect(outside).toEqual(rgba(tokenValue(page, '--win-control-fill-color-default')));
    // A ToggleButton has names of its own.
    expect(paint(part(page.querySelector('win-toggle-button')!, 'base')).background).toEqual(outside);
  });

  it('a color for each theme', async () => {
    const markup = '<win-button style="--win-button-background: light-dark(#f00, #00f)">B</win-button>';
    expect(paint(part(await fixture(markup, 'light'), 'base')).background).toEqual(RED);
    expect(paint(part(await fixture(markup, 'dark'), 'base')).background).toEqual(BLUE);
  });

  it('win-split-button: the halves, the arrow and the line between them', async () => {
    const style = names({
      'split-button-background': '#f00',
      'split-button-foreground': '#0f0',
      'split-button-foreground-secondary': '#00f',
      'split-button-border-brush-divider': '#0f0',
    });
    const el = await fixture(`<win-split-button style="${still} ${style}">S</win-split-button>`);
    const [first, second] = ['.primary', '.secondary'].map((half) => getComputedStyle(shadow(el, half)));
    expect([first, second].map((s) => rgba(s.backgroundColor))).toEqual([RED, RED]);
    expect([first, second].map((s) => rgba(s.color))).toEqual([LIME, BLUE]);
    expect(rgba(getComputedStyle(shadow(el, '.primary'), '::before').backgroundColor)).toEqual(LIME);

    const checked = await fixture(`<win-toggle-split-button checked style="${still} ${three('split-button', '-checked')}">S</win-toggle-split-button>`);
    for (const half of ['.primary', '.secondary']) {
      const s = getComputedStyle(shadow(checked, half));
      expect(rgba(s.backgroundColor)).toEqual(RED);
      expect(rgba(s.color)).toEqual(LIME);
      expect(rgba(getComputedStyle(shadow(checked, half), '::after').borderTopColor)).toEqual(BLUE);
    }
  });

  it.each(['win-text-box', 'win-password-box', 'win-number-box', 'win-auto-suggest-box'])('%s: the TextControl names', async (tag) => {
    const markup = (style: string, more = '') => `<${tag} header="H" placeholder="P" ${more} style="${style}"></${tag}>`;
    const placeholder = (el: Element) => rgba(getComputedStyle(part(el, 'placeholder')).color);
    const more = (state = '') => names({ [`text-control-placeholder-foreground${state}`]: '#0ff', [`text-control-header-foreground${state}`]: '#f0f' });

    const el = await fixture(markup(`${three('text-control')}; ${more()}`));
    expect(paint(part(el, 'base'))).toEqual(ALL);
    expect(placeholder(el)).toEqual([0, 255, 255, 1]);
    expect(rgba(getComputedStyle(part(el, 'header')).color)).toEqual([255, 0, 255, 1]);

    const disabled = await fixture(markup(`${three('text-control', '-disabled')}; ${more('-disabled')}`, 'disabled'));
    expect(paint(part(disabled, 'base'))).toEqual(ALL);
    expect(placeholder(disabled)).toEqual([0, 255, 255, 1]);
    expect(rgba(getComputedStyle(part(disabled, 'header')).color)).toEqual([255, 0, 255, 1]);

    const focused = await fixture(markup(three('text-control', '-focused')));
    focused.focus();
    await settle(focused.parentElement!);
    const s = getComputedStyle(part(focused, 'base'));
    expect(rgba(s.backgroundColor)).toEqual(RED);
    expect(rgba(s.color)).toEqual(LIME);
    expect(rgba(s.borderTopColor)).toEqual(BLUE);
    expect(s.backgroundImage).toContain('rgb(0, 0, 255)');
    focused.blur();
  });

  it('win-navigation-view: the pane, the content, an item and its indicator', async () => {
    const style = names({
      'navigation-view-expanded-pane-background': '#f00',
      'navigation-view-content-background': '#0f0',
      'navigation-view-content-grid-border-brush': '#00f',
      'navigation-view-item-foreground': '#0f0',
      'navigation-view-item-background-selected': '#f00',
      'navigation-view-item-foreground-selected': '#00f',
      'navigation-view-selection-indicator-foreground': '#0f0',
      'navigation-view-item-header-foreground': '#f00',
      'navigation-view-item-separator-foreground': '#00f',
      'top-navigation-view-item-foreground': '#f00',
      'top-navigation-view-item-background-selected': '#0f0',
      'navigation-view-top-pane-background': '#00f',
    });
    const view = await fixture<HTMLElement & { paneDisplayMode: string }>(`<win-navigation-view pane-display-mode="left" style="width: 900px; height: 400px; ${style}">
      <win-navigation-view-item slot="menu" selected>One</win-navigation-view-item>
      <win-navigation-view-item slot="menu">Two</win-navigation-view-item>
      <win-navigation-view-item-separator slot="menu"></win-navigation-view-item-separator>
      <win-navigation-view-item-header slot="menu">Head</win-navigation-view-item-header>
    </win-navigation-view>`);
    await wait(100);
    const [one, two] = view.querySelectorAll('win-navigation-view-item');
    const color = (el: Element, property: 'color' | 'backgroundColor' | 'borderTopColor') => rgba(getComputedStyle(el)[property]);
    expect(color(shadow(view, '.nav'), 'backgroundColor')).toEqual(RED);
    expect(color(part(view, 'content'), 'backgroundColor')).toEqual(LIME);
    expect(color(part(view, 'content'), 'borderTopColor')).toEqual(BLUE);
    expect(color(shadow(one, '.row'), 'backgroundColor')).toEqual(RED);
    expect(color(shadow(one, '.row'), 'color')).toEqual(BLUE);
    expect(color(shadow(one, '.indicator'), 'backgroundColor')).toEqual(LIME);
    expect(color(shadow(two, '.row'), 'color')).toEqual(LIME);
    expect(color(view.querySelector('win-navigation-view-item-separator')!, 'backgroundColor')).toEqual(BLUE);
    expect(color(view.querySelector('win-navigation-view-item-header')!, 'color')).toEqual(RED);

    view.paneDisplayMode = 'top';
    await settle(view.parentElement!);
    await wait(100);
    expect(color(shadow(one, '.row'), 'backgroundColor')).toEqual(LIME);
    expect(color(shadow(two, '.row'), 'color')).toEqual(RED);
    expect(rgba(getComputedStyle(shadow(view, '.root'), '::before').backgroundColor)).toEqual(BLUE);
  });
});
