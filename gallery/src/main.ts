import '@winonweb/tokens/index.css';
import './gallery.css';
import type {
  AutoSuggestBoxQuerySubmittedDetail,
  AutoSuggestBoxTextChangedDetail,
  WinAutoSuggestBox,
  WinNavigationView,
  WinNavigationViewItem,
} from '@winonweb/components';
import '@winonweb/components';
import { html, nothing, render, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { categories, controls } from './controls/index.js';
import { categoryPage, controlPage, homePage, notFoundPage, pageFoot, search, searchPage } from './pages.js';
import { restoreAccent, settingsPage } from './settings.js';
import { glyph, type Category, type Control } from './types.js';

const SITE = 'WinOnWeb Gallery';
/** What the page shows results for. */
let query = '';

// --- Shell ---------------------------------------------------------------------------------

/** How many new controls a category has. */
function newCount(c: Category): TemplateResult | typeof nothing {
  const n = c.controls.filter((control) => control.isNew).length;
  return n ? html`<win-info-badge slot="info-badge" value=${n} aria-label="${n} new"></win-info-badge>` : nothing;
}

restoreAccent();
render(
  html`
    <win-navigation-view class="shell" pane-title="WinOnWeb" label="Gallery" back-button="collapsed" @selectionchanged=${onSelection}>
      <win-auto-suggest-box
        slot="auto-suggest-box"
        query-icon=${glyph(0xe721)}
        placeholder="Search controls"
        aria-label="Search controls"
        text-member-path="name"
        @textchanged=${onSearchText}
        @querysubmitted=${onSearch}
      ></win-auto-suggest-box>
      <win-navigation-view-item slot="menu" value="" icon=${glyph(0xe80f)}>Home</win-navigation-view-item>
      <win-navigation-view-item-separator slot="menu"></win-navigation-view-item-separator>
      ${categories.map(
        (c) => html`<win-navigation-view-item slot="menu" value="category/${c.id}" icon=${glyph(c.glyph)}
          >${c.name}${newCount(c)}${c.controls.map(
            (control) =>
              html`<win-navigation-view-item slot="menu" value=${control.id}
                >${control.name}${control.isNew
                  ? html`<win-info-badge slot="info-badge" aria-label="New"></win-info-badge>`
                  : nothing}</win-navigation-view-item
              >`,
          )}</win-navigation-view-item
        >`,
      )}
      <main class="page"></main>
    </win-navigation-view>
  `,
  document.body,
);

const view = document.querySelector<WinNavigationView>('.shell')!;
const main = document.querySelector<HTMLElement>('.page')!;
const box = document.querySelector<WinAutoSuggestBox>('win-auto-suggest-box')!;
const items = [...view.querySelectorAll<WinNavigationViewItem>('win-navigation-view-item')];

// In a narrow window the menu button lies over the page, which makes room for it.
const makeRoom = (): void => void main.classList.toggle('under-button', view.displayMode === 'minimal');
view.addEventListener('displaymodechanged', makeRoom);
void view.updateComplete.then(makeRoom);

// --- Routes --------------------------------------------------------------------------------

const route = (): string => location.hash.replace(/^#\/?/, '');

function page(path: string): { title: string; content: TemplateResult; item: WinNavigationViewItem | null } {
  const [id, rest] = path.split('/');
  const item = items.find((i) => i.value === path) ?? items.find((i) => i.value === id) ?? null;
  if (!id) return { title: '', content: homePage(show), item };
  if (id === 'settings') return { title: 'Settings', content: settingsPage(show), item: view.settingsItem };
  const category = id === 'category' && categories.find((c) => c.id === rest);
  if (category) return { title: category.name, content: categoryPage(category), item };
  const control = controls.find((c) => c.id === id);
  if (control) return { title: control.name, content: controlPage(control, rest === 'api' ? 'api' : 'examples', show), item };
  return { title: 'Not found', content: notFoundPage(), item: null };
}

/** Render the page for the address, or the results while there is something to search for. */
function show(): void {
  const { title, content, item } = page(route());
  const searching = query.trim() !== '';
  document.title = searching ? `Search - ${SITE}` : title ? `${title} - ${SITE}` : SITE;
  render(html`${searching ? searchPage(query) : keyed(route().split('/api')[0], content)}${pageFoot()}`, main);
  if (searching || view.selectedItem === item) return;
  const parent = item?.parentElement;
  if (parent && parent !== view) (parent as WinNavigationViewItem).expanded = true;
  view.selectedItem = item;
}

function onSelection(e: CustomEvent): void {
  const { item, isSettings } = e.detail as { item: WinNavigationViewItem | null; isSettings: boolean };
  const path = isSettings ? 'settings' : item?.value;
  if (path === undefined || route().split('/api')[0] === path) return;
  location.hash = `#/${path}`;
}

let last = route();
addEventListener('hashchange', () => {
  query = '';
  box.value = '';
  show();
  // A tab of the same page stays where it is.
  if (route().split('/')[0] !== last.split('/')[0] || route().startsWith('category')) main.scrollIntoView({ block: 'start' });
  last = route();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', show);

// --- Search --------------------------------------------------------------------------------

function onSearchText(e: CustomEvent<AutoSuggestBoxTextChangedDetail>): void {
  const { reason, text } = e.detail;
  if (reason !== 'user-input') return;
  box.itemsSource = text.trim() ? search(text) : [];
  // An empty box brings the page back.
  if (!text.trim() && query) {
    query = '';
    show();
  }
}

/** Go to the chosen control, or to the one with that name; else list what was found. */
function onSearch(e: CustomEvent<AutoSuggestBoxQuerySubmittedDetail>): void {
  const text = e.detail.queryText.trim();
  const control =
    (e.detail.chosenSuggestion as Control | null) ?? controls.find((c) => c.name.toLowerCase() === text.toLowerCase());
  if (!text) return;
  if (view.displayMode !== 'expanded') view.paneOpen = false;
  if (control && route() !== control.id) {
    location.hash = `#/${control.id}`;
    return;
  }
  query = control ? '' : text;
  if (control) box.value = '';
  show();
}

show();

// Vite would otherwise render the shell a second time.
if (import.meta.hot) import.meta.hot.accept(() => location.reload());
