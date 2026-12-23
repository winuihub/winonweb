import { StrictMode, createRef, useState, type ComponentType, type ReactNode } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { WinButton, WinListView, WinSlider, WinTextBox } from '@winonweb/components';
import * as all from '@winonweb/react';
import {
  Button, CheckBox, ComboBox, ComboBoxItem, ContentDialog, InfoBar, ListView, ListViewItem, RadioButton, RadioButtons,
  Slider, TextBox, ToggleSwitch, ToolTip,
} from '@winonweb/react';

let root: Root;
let host: HTMLElement;
const errors = vi.spyOn(console, 'error');

beforeEach(() => {
  errors.mockClear();
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});
afterEach(async () => {
  root.unmount();
  host.remove();
  expect(errors).not.toHaveBeenCalled();
});

const settle = () => new Promise((r) => setTimeout(r, 30));
const render = async (node: ReactNode) => {
  root.render(node);
  await settle();
};
const get = <T extends Element>(selector: string) => host.querySelector(selector) as T;

describe('@winonweb/react', () => {
  it('has every control, each with its element', async () => {
    const controls = Object.entries(all) as Array<[string, ComponentType<{ ref?: unknown }>]>;
    expect(controls.length).toBeGreaterThanOrEqual(48);
    for (const [name, Control] of controls) {
      const ref = createRef<HTMLElement>();
      root.render(<Control key={name} ref={ref} />);
      await vi.waitFor(() => expect(ref.current, name).not.toBeNull());
      const el = ref.current!;
      expect(el.localName, name).toMatch(/^win-/);
      expect(customElements.get(el.localName), name).toBe(el.constructor);
    }
  });

  it('sets properties, and puts back the default of one that is gone', async () => {
    await render(<Slider min={10} max={300} value={150} aria-label="Size" className="big" style={{ width: 200 }} />);
    const el = get<WinSlider>('win-slider');
    expect([el.min, el.max, el.value]).toEqual([10, 300, 150]);
    expect([el.className, el.style.width, el.getAttribute('aria-label')]).toEqual(['big', '200px', 'Size']);
    await render(<Slider value={50} aria-label="Size" />);
    expect([el.min, el.max, el.value, el.className]).toEqual([0, 100, 50, '']);
  });

  it('takes false for an answer', async () => {
    await render(<InfoBar open closable={false} heading="Hi" hidden={false} />);
    const el = get<HTMLElementTagNameMap['win-info-bar']>('win-info-bar');
    expect([el.open, el.closable, el.hidden]).toEqual([true, false, false]);
  });

  it('keeps what people did with a control when something else changes', async () => {
    await render(<CheckBox checked={false}>One</CheckBox>);
    const el = get<HTMLElementTagNameMap['win-checkbox']>('win-checkbox');
    await userEvent.click(el);
    await render(<CheckBox checked={false} disabled>Two</CheckBox>);
    expect([el.checked, el.disabled, el.textContent]).toEqual([true, true, 'Two']);
  });

  it('works with state while typing, and when the state changes it', async () => {
    const seen = vi.fn();
    function Form() {
      const [name, setName] = useState('Ann');
      seen(name);
      return (
        <div style={{ display: 'grid', width: 300 }}>
          <TextBox header="Name" value={name} onInput={(e) => setName(e.currentTarget.value)} />
          <Button appearance="accent" onClick={() => setName('')}>Clear</Button>
          <output>{name}</output>
        </div>
      );
    }
    await render(<StrictMode><Form /></StrictMode>);
    const box = get<WinTextBox>('win-text-box');
    await userEvent.click(box);
    await userEvent.keyboard('{End}ie');
    expect(box.value).toBe('Annie');
    await expect.poll(() => get('output').textContent).toBe('Annie');
    expect(get<WinButton>('win-button').appearance).toBe('accent');
    await userEvent.click(get('win-button'));
    await expect.poll(() => box.value).toBe('');
    expect(get('output').textContent).toBe('');
  });

  it('fires each event once, with its detail, at the latest handler', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const list = (onItemClick: (text: string | null) => void) => (
      <StrictMode>
        <ListView itemClickEnabled onItemClick={(e) => onItemClick(e.detail.item.textContent)}>
          <ListViewItem>A</ListViewItem>
          <ListViewItem>B</ListViewItem>
        </ListView>
      </StrictMode>
    );
    await render(list(first));
    await render(list(second));
    await userEvent.click(get('win-list-view-item:last-of-type'));
    expect(first).not.toHaveBeenCalled();
    expect(second.mock.calls).toEqual([['B']]);
    expect(get<WinListView>('win-list-view').selectedIndex).toBe(1);
  });

  it('fires change once, though React knows that name too', async () => {
    const change = vi.fn();
    const click = vi.fn();
    await render(<ToggleSwitch header="Wifi" onChange={(e) => change(e.currentTarget.checked)} onClick={click} />);
    await userEvent.click(get('win-toggle-switch'));
    expect(change.mock.calls).toEqual([[true]]);
    expect(click).toHaveBeenCalledOnce();
  });

  it('selects by a value that is set before or with the items', async () => {
    await render(
      <>
        <ComboBox value="b" label="Size"><ComboBoxItem value="a">A</ComboBoxItem><ComboBoxItem value="b">B</ComboBoxItem></ComboBox>
        <RadioButtons value="2" header="Pick"><RadioButton value="1">1</RadioButton><RadioButton value="2">2</RadioButton></RadioButtons>
      </>,
    );
    expect(get<HTMLElementTagNameMap['win-combo-box']>('win-combo-box').value).toBe('b');
    expect(get<HTMLElementTagNameMap['win-radio-group']>('win-radio-group').value).toBe('2');
  });

  it('opens and closes a dialog from state, and can keep it open', async () => {
    const closed = vi.fn();
    const dialog = (open: boolean) => (
      <ContentDialog open={open} heading="Sure?" primaryButtonText="Yes" onClosed={(e) => closed(e.detail.result)}>Text</ContentDialog>
    );
    await render(dialog(false));
    const el = get<HTMLElementTagNameMap['win-content-dialog']>('win-content-dialog');
    expect(el.open).toBe(false);
    await render(dialog(true));
    expect(el.open).toBe(true);
    await render(dialog(false));
    await expect.poll(() => closed.mock.calls).toEqual([['none']]);
  });

  it('puts content in slots, and points a tooltip at an element', async () => {
    await render(
      <>
        <Button id="save"><svg slot="icon" width="16" height="16" />Save</Button>
        <ToolTip htmlFor="save">Saves it</ToolTip>
      </>,
    );
    const button = get<WinButton>('win-button');
    const icon = button.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="icon"]')!;
    expect(icon.assignedElements()).toEqual([get('svg')]);
    expect(get<HTMLElementTagNameMap['win-tooltip']>('win-tooltip').htmlFor).toBe('save');
  });

  it('adds, removes and sorts the items of a list while they move', async () => {
    const names = () => get<WinListView>('win-list-view').items.map((i) => i.textContent);
    const list = (...items: string[]) => (
      <ListView aria-label="Things">{items.map((i) => <ListViewItem key={i}>{i}</ListViewItem>)}</ListView>
    );
    await render(list('a', 'b', 'c'));
    // What fades out is a copy in the list for a tenth of a second, which React does not know.
    const copies: string[] = [];
    const watch = new MutationObserver((all) => {
      for (const m of all) for (const n of m.addedNodes) if ((n as Element).slot === 'win-leaving') copies.push(n.textContent!);
    });
    watch.observe(get('win-list-view'), { childList: true });
    await render(list('a', 'c'));
    await vi.waitFor(() => expect(copies).toEqual(['b']));
    expect(names()).toEqual(['a', 'c']);
    await render(list('c', 'a', 'd'));
    expect(names()).toEqual(['c', 'a', 'd']);
    await vi.waitFor(() => expect(get('win-list-view').children.length).toBe(3));
    await render(list('d'));
    await render(null);
  });

  it('renders on a server, and takes over from it', async () => {
    const page = <Button disabled className="x">Save</Button>;
    const html = renderToString(page);
    expect(html).toBe('<win-button class="x">Save</win-button>');
    root.unmount();
    host.innerHTML = html;
    root = hydrateRoot(host, page);
    await settle();
    expect(get<WinButton>('win-button').disabled).toBe(true);
  });
});

/** Never called: the type checker reads it. */
export const types = () => (
  <>
    <Button appearance="subtle" onClick={(e) => e.currentTarget.focus()} ref={createRef<WinButton>()} data-x="1" />
    {/* @ts-expect-error: not an appearance */}
    <Button appearance="loud" />
    {/* @ts-expect-error: no such property */}
    <Button colour="red" />
    {/* @ts-expect-error: a number */}
    <Slider max="10" />
    <InfoBar onClosed={(e) => { const reason: 'close-button' | 'programmatic' = e.detail.reason; return void reason; }} />
  </>
);
