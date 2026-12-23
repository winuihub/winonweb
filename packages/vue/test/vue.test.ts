import { createApp, createSSRApp, h, nextTick, reactive, ref, type App, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinSlider } from '@winonweb/components';
import * as all from '@winonweb/vue';
import { Button, InfoBar, Slider, TextBox } from '@winonweb/vue';

const components = { ...all } as unknown as Record<string, Component>;
let app: App | undefined;
let host: HTMLElement;
const warnings = vi.spyOn(console, 'warn');

beforeEach(() => {
  warnings.mockClear();
  host = document.body.appendChild(document.createElement('div'));
});
afterEach(() => {
  app?.unmount();
  app = undefined;
  host.remove();
  // Not about the package: what Lit says in development, and Vue's compiler outside of a build.
  const ours = warnings.mock.calls.map(String).filter((text) => !/lit\.dev\/msg|decodeEntities/.test(text));
  expect(ours).toEqual([]);
});

const settle = async () => {
  await nextTick();
  await new Promise((r) => setTimeout(r, 20));
};
/** A template as in a .vue file, with the controls by name. */
const mount = async (template: string, state: object = {}) => {
  app = createApp({ components, template, setup: () => state });
  app.mount(host);
  await settle();
};
const get = <K extends keyof HTMLElementTagNameMap>(tag: K, more = '') => host.querySelector(`${tag}${more}`) as HTMLElementTagNameMap[K];

describe('@winonweb/vue', () => {
  it('has every control, each with its element', async () => {
    const names = Object.keys(components);
    expect(names.length).toBeGreaterThanOrEqual(48);
    for (const name of names) {
      await mount(`<${name} />`);
      const el = host.firstElementChild!;
      expect(el.localName, name).toMatch(/^win-/);
      expect(customElements.get(el.localName), name).toBe(el.constructor);
      app!.unmount();
    }
    app = undefined;
  });

  it('sets properties, with numbers from text, and puts back the default of one that is gone', async () => {
    const more = ref<number | undefined>(300);
    await mount('<Slider min="10" :max="more" :value="150" aria-label="Size" class="big" style="width: 200px" />', { more });
    const el = get('win-slider');
    expect([el.min, el.max, el.value]).toEqual([10, 300, 150]);
    expect([el.className, el.style.width, el.getAttribute('aria-label')]).toEqual(['big', '200px', 'Size']);
    more.value = undefined;
    await settle();
    expect([el.min, el.max]).toEqual([10, 100]);
  });

  it('takes a bare attribute for true, and leaves what is not given', async () => {
    await mount('<InfoBar open heading="Hi" /><InfoBar :closable="false" /><ToggleSwitch on-content="Yes" />');
    const [first, second] = host.querySelectorAll('win-info-bar');
    expect([first.open, first.closable]).toEqual([true, true]);
    expect([second.open, second.closable]).toEqual([false, false]);
    expect(get('win-toggle-switch').onContent).toBe('Yes');
  });

  it('binds v-model both ways', async () => {
    const state = reactive({ name: 'Ann', on: false, size: 'b', row: -1, level: 5, way: '1' });
    await mount(
      `<TextBox v-model="state.name" header="Name" />
       <ToggleSwitch v-model="state.on" header="Wifi" />
       <ComboBox v-model="state.size" label="Size"><ComboBoxItem v-for="s in ['a', 'b']" :value="s">{{ s }}</ComboBoxItem></ComboBox>
       <ListView v-model="state.row"><ListViewItem>A</ListViewItem><ListViewItem>B</ListViewItem></ListView>
       <NumberBox v-model="state.level" header="Level" />
       <RadioButtons v-model="state.way" header="Way"><RadioButton value="1">1</RadioButton><RadioButton value="2">2</RadioButton></RadioButtons>`,
      { state },
    );
    expect([get('win-text-box').value, get('win-combo-box').value, get('win-number-box').value]).toEqual(['Ann', 'b', 5]);
    expect(get('win-radio-group').value).toBe('1');

    await userEvent.click(get('win-text-box'));
    await userEvent.keyboard('{End}ie');
    await userEvent.click(get('win-toggle-switch'));
    await userEvent.click(get('win-list-view-item', ':last-of-type'));
    await userEvent.click(get('win-radio-button', ':last-of-type'));
    await expect.poll(() => ({ ...state })).toEqual({ name: 'Annie', on: true, size: 'b', row: 1, level: 5, way: '2' });

    Object.assign(state, { name: '', on: false, size: 'a', row: 0, way: '1' });
    await settle();
    expect([get('win-text-box').value, get('win-toggle-switch').checked, get('win-combo-box').value]).toEqual(['', false, 'a']);
    expect([get('win-list-view').selectedIndex, get('win-radio-group').value]).toEqual([0, '1']);
  });

  it('binds v-model:open', async () => {
    const open = ref(true);
    await mount('<InfoBar v-model:open="open" heading="Hi" />', { open });
    const bar = get('win-info-bar');
    expect(bar.open).toBe(true);
    await userEvent.click(bar.shadowRoot!.querySelector('[part~="close-button"]')!);
    await expect.poll(() => open.value).toBe(false);
    open.value = true;
    await settle();
    expect(bar.open).toBe(true);
  });

  it('fires each event once, with its detail', async () => {
    const click = vi.fn();
    const change = vi.fn();
    const tap = vi.fn();
    await mount(
      `<ListView item-click-enabled @item-click="(e) => click(e.detail.item.textContent)"><ListViewItem>A</ListViewItem></ListView>
       <CheckBox @change="(e) => change(e.target.checked)" @click="tap">Yes</CheckBox>`,
      { click, change, tap },
    );
    await userEvent.click(get('win-list-view-item'));
    await userEvent.click(get('win-checkbox'));
    expect(click.mock.calls).toEqual([['A']]);
    expect(change.mock.calls).toEqual([[true]]);
    expect(tap).toHaveBeenCalledOnce();
  });

  it('puts content in slots, also text, a component and what changes', async () => {
    const badge = ref(false);
    await mount(
      `<Expander><template #header>Title <b>bold</b></template>Body</Expander>
       <NavigationViewItem>Mail<template #info-badge><InfoBadge v-if="badge" :value="3" /></template></NavigationViewItem>`,
      { badge },
    );
    const header = get('win-expander').shadowRoot!.querySelector<HTMLSlotElement>('slot[name="header"]')!;
    expect(header.assignedElements().map((e) => [e.localName, e.textContent])).toEqual([['span', 'Title '], ['b', 'bold']]);
    expect(get('win-info-badge')).toBeNull();
    badge.value = true;
    await settle();
    expect([get('win-info-badge').slot, get('win-info-badge').value]).toEqual(['info-badge', 3]);
    expect(get('win-navigation-view-item').textContent).toContain('Mail');
  });

  it('adds, removes and sorts the items of a list while they move', async () => {
    const items = ref(['a', 'b', 'c']);
    await mount(`<ListView aria-label="Things"><ListViewItem v-for="i in items" :key="i">{{ i }}</ListViewItem></ListView>`, { items });
    const names = () => get('win-list-view').items.map((i) => i.textContent);
    // What fades out is a copy in the list for a tenth of a second, which Vue does not know.
    const copies: string[] = [];
    const watch = new MutationObserver((all) => {
      for (const m of all) for (const n of m.addedNodes) if ((n as Element).slot === 'win-leaving') copies.push(n.textContent!);
    });
    watch.observe(get('win-list-view'), { childList: true });
    items.value = ['a', 'c'];
    await settle();
    await vi.waitFor(() => expect(copies).toEqual(['b']));
    expect(names()).toEqual(['a', 'c']);
    items.value = ['c', 'a', 'd'];
    await settle();
    expect(names()).toEqual(['c', 'a', 'd']);
    items.value = [];
    await settle();
    expect(names()).toEqual([]);
  });

  it('renders on a server, and takes over from it', async () => {
    const page = () => h(Button, { disabled: true, class: 'x' }, () => 'Save');
    const html = await renderToString(createSSRApp(page));
    expect(html).toContain('<win-button class="x">');
    host.innerHTML = html;
    app = createSSRApp(page);
    app.mount(host);
    await settle();
    expect(host.querySelectorAll('win-button').length).toBe(1);
    expect(get('win-button').disabled).toBe(true);
  });
});

/** Never called: the type checker reads it. */
export const types = () => {
  type Props<C extends abstract new () => { $props: unknown }> = InstanceType<C>['$props'];
  const button: Props<typeof Button> = { appearance: 'subtle', id: 'x', onClick: (e) => e.clientX };
  // @ts-expect-error: not an appearance
  const loud: Props<typeof Button> = { appearance: 'loud' };
  const box: Props<typeof TextBox> = { modelValue: '', 'onUpdate:modelValue': (v) => v.trim() };
  const bar: Props<typeof InfoBar> = { onClosed: (e) => void (e.detail.reason satisfies 'close-button' | 'programmatic') };
  const slider: WinSlider = new Slider().$el;
  return [h(Button, button), loud, box, bar, slider];
};
