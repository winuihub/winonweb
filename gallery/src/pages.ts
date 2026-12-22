import api from 'virtual:api';
import { html, nothing, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { ApiEntry } from './api-types.js';
import { highlight } from './code.js';
import { categories, controls } from './controls/index.js';
import { actualTheme } from '@winonweb/tokens/theme';
import { design } from './design.js';
import './example.js';
import { iconGroups } from './icons.js';
import { brushesOf, resources, restylable, searchResources } from './resources.js';
import { glyph, type Category, type Control } from './types.js';

/** The parts of the gallery, and all their pages. */
export const sections: Category[] = [design, ...categories];
export const pages: Control[] = sections.flatMap((s) => s.controls);

const card = (c: Control): TemplateResult => html`
  <a class="card win-focus-ring" href="#/${c.id}">
    <span class="card-icon glyph" aria-hidden="true">${glyph(c.glyph)}</span>
    <span class="card-text">
      <span class="card-name">${c.name}${c.isNew ? html`<span class="badge">New</span>` : nothing}</span>
      <span class="card-summary">${c.summary}</span>
    </span>
  </a>
`;

const cards = (list: Control[]): TemplateResult => html`<div class="cards">${repeat(list, (c) => c.id, card)}</div>`;

// --- Home ----------------------------------------------------------------------------------

/** How to start, for each way to use the controls: what to run, and what to write. */
const START: Array<{ name: string; run?: string; js?: string; html: string }> = [
  {
    name: 'React',
    run: 'npm install @winonweb/react @winonweb/tokens',
    js: `import '@winonweb/tokens/index.css'; // once, in the app\nimport { Button } from '@winonweb/react';`,
    html: '<Button appearance="accent">Save</Button>',
  },
  {
    name: 'Vue',
    run: 'npm install @winonweb/vue @winonweb/tokens',
    js: `import '@winonweb/tokens/index.css'; // once, in the app\nimport { Button } from '@winonweb/vue';`,
    html: '<Button appearance="accent">Save</Button>',
  },
  {
    name: 'Angular, Svelte and others',
    run: 'npm install @winonweb/components @winonweb/tokens',
    js: `import '@winonweb/tokens/index.css'; // once, in the app\nimport '@winonweb/components/button.js';`,
    html: '<win-button appearance="accent">Save</win-button>',
  },
  {
    name: 'Without a build',
    html: `<link rel="stylesheet" href="https://cdn.winuihub.com/winonweb/beta/winonweb.css">
<script type="module" src="https://cdn.winuihub.com/winonweb/beta/winonweb.js"></script>

<win-button appearance="accent">Save</win-button>`,
  },
];

const block = (label: string, code: string): TemplateResult =>
  html`<pre class="source-code" tabindex="0" role="group" aria-label=${label}><code>${unsafeHTML(code)}</code></pre>`;

/** Where to go from the gallery, at the end of every page. */
const LINKS: Array<[text: string, href: string]> = [
  ['GitHub', 'https://github.com/winuihub/winonweb'],
  ['npm', 'https://www.npmjs.com/org/winonweb'],
  ['Changelog', 'https://github.com/winuihub/winonweb/blob/main/CHANGELOG.md'],
  ['Report a problem', 'https://github.com/winuihub/winonweb/issues'],
  ['WinUI Hub', 'https://winuihub.com/'],
];

export const pageFoot = (): TemplateResult => html`
  <footer class="page-foot">
    ${LINKS.map(([text, href]) => html`<win-hyperlink-button href=${href}>${text}</win-hyperlink-button>`)}
  </footer>
`;

/** Which of them is on show. */
let start = START[0];

const startSection = (refresh: () => void): TemplateResult => html`
  <section class="start">
    <h2>Get started</h2>
    <win-selector-bar
      aria-label="What you use"
      .selectedIndex=${START.indexOf(start)}
      @selectionchanged=${(e: CustomEvent) => {
        const next = START.find((s) => s.name === e.detail.item?.value);
        if (!next || next === start) return;
        start = next;
        refresh();
      }}
      >${START.map(({ name }) => html`<win-selector-bar-item value=${name}>${name}</win-selector-bar-item>`)}</win-selector-bar
    >
    ${start.run ? block('Install', start.run) : nothing}
    ${block('Example', [start.js && highlight(start.js, 'JavaScript'), highlight(start.html, 'HTML')].filter(Boolean).join('\n\n'))}
  </section>
`;

export const homePage = (refresh: () => void): TemplateResult => html`
  <header class="page-head home-head">
    <h1>WinOnWeb</h1>
    <p>
      ${controls.length} controls that look and behave as WinUI 3 does, down to the pixel, with its colors, borders, type and
      materials for your own parts of an app. They are standard web components: use them in React, Vue, Angular or plain
      HTML. This is not a Microsoft product.
    </p>
  </header>
  <div class="home-links">
    <win-hyperlink-button href="https://github.com/winuihub/winonweb">GitHub</win-hyperlink-button>
    <win-hyperlink-button href="https://www.npmjs.com/org/winonweb">npm</win-hyperlink-button>
    <win-hyperlink-button href="https://winuihub.com/">WinUI Hub</win-hyperlink-button>
  </div>
  ${startSection(refresh)}
  <section>
    <h2>New</h2>
    ${cards(pages.filter((c) => c.isNew))}
  </section>
  ${sections.map((c) => html`<section><h2>${c.name}</h2>${cards(c.controls)}</section>`)}
`;

// --- Lists ---------------------------------------------------------------------------------

export const categoryPage = (category: Category): TemplateResult => html`
  <header class="page-head"><h1>${category.name}</h1></header>
  ${cards(category.controls)}
`;

const words = (text: string): string[] => text.toLowerCase().split(/\s+/).filter(Boolean);

/** The pages that have all the words, those with a name that starts with them first. */
export function search(query: string): Control[] {
  const wanted = words(query);
  const typed = wanted.join('');
  const rank = (c: Control): number => {
    const name = c.name.toLowerCase();
    return name.startsWith(typed) ? 0 : name.includes(typed) ? 1 : 2;
  };
  return pages
    .filter((c) => {
      const text = [c.name, c.summary, c.keywords, ...c.tags].join(' ').toLowerCase();
      return wanted.every((w) => text.includes(w)) || c.name.toLowerCase().includes(typed);
    })
    .sort((a, b) => rank(a) - rank(b));
}

export function searchPage(query: string): TemplateResult {
  const found = search(query);
  const named = searchResources(query);
  const count = (n: number, what: string) => `${n || 'No'} ${what}${n === 1 ? '' : 's'}`;
  return html`
    <header class="page-head">
      <h1>Results for "${query.trim()}"</h1>
      <p role="status">${found.length || !named.length ? count(found.length, 'page') : ''}${found.length && named.length ? ' and ' : ''}${named.length ? count(named.length, 'theme resource') : ''}</p>
    </header>
    ${cards(found)} ${named.length ? html`<h2>Theme resources</h2><gallery-resources .items=${named}></gallery-resources>` : nothing}
  `;
}

export const notFoundPage = (): TemplateResult => html`
  <header class="page-head">
    <h1>There is no such page</h1>
    <p>It may have been renamed. Search for it, or start from <a href="#/">all controls</a>.</p>
  </header>
`;

// --- A control -----------------------------------------------------------------------------

type Tab = 'examples' | 'api';

/** The theme of the examples, when it is not the page's. */
let exampleTheme: '' | 'light' | 'dark' = '';

export function controlPage(control: Control, tab: Tab, refresh: () => void): TemplateResult {
  const dark = (exampleTheme || actualTheme()) === 'dark';
  const category = sections.find((c) => c.controls.includes(control))!;
  return html`
    <header class="page-head">
      <win-breadcrumb-bar class="page-path" aria-label="Path">
        <win-breadcrumb-bar-item href="#/">Home</win-breadcrumb-bar-item>
        <win-breadcrumb-bar-item href="#/category/${category.id}">${category.name}</win-breadcrumb-bar-item>
        <win-breadcrumb-bar-item>${control.name}</win-breadcrumb-bar-item>
      </win-breadcrumb-bar>
      <h1>${control.name}</h1>
      <p>${prose(control.about)}</p>
    </header>
    <div class="page-bar">
      ${control.tags.length
        ? html`<win-selector-bar
            aria-label=${control.name}
            .selectedIndex=${tab === 'api' ? 1 : 0}
            @selectionchanged=${(e: CustomEvent) => {
              const value = e.detail.item?.value;
              if (value) location.hash = value === 'api' ? `#/${control.id}/api` : `#/${control.id}`;
            }}
          >
            <win-selector-bar-item value="examples">Examples</win-selector-bar-item>
            <win-selector-bar-item value="api">API</win-selector-bar-item>
          </win-selector-bar>`
        : html`<span></span>`}
      ${tab === 'examples'
        ? html`<win-button
            appearance="subtle"
            @click=${() => {
              const next = dark ? 'light' : 'dark';
              exampleTheme = next === actualTheme() ? '' : next;
              refresh();
            }}
            ><span slot="icon" class="glyph">${glyph(dark ? 0xe706 : 0xe708)}</span>${dark ? 'Show in light' : 'Show in dark'}</win-button
          >`
        : nothing}
    </div>
    ${tab === 'examples'
      ? repeat(
          control.examples,
          (e) => `${control.id}/${e.title}`,
          (e) => html`<gallery-example .example=${e} theme=${exampleTheme}></gallery-example>`,
        )
      : control.tags.map(apiSection)}
    ${control.resources ? resourceSection(control.resources) : nothing} ${control.restylable ? restylableSection() : nothing} ${control.icons ? iconSection() : nothing}
  `;
}

/** The theme resources of a page about design. */
function resourceSection(groups: string[]): TemplateResult {
  const items = resources.filter((r) => groups.includes(r.group));
  return html`
    <section class="resource-section">
      <h2>Theme resources</h2>
      <p>
        The name in CSS, and under it WinUI's. The buttons copy it as you write it in CSS or XAML.${groups.includes('color/text')
          ? ' Values that come from the accent color are those of the blue that Windows starts with.'
          : ''}
      </p>
      <gallery-resources .items=${items} ?filter=${items.length > 20}></gallery-resources>
    </section>
  `;
}

/** The controls that have names to restyle by, with a link to the list of each. */
const restylableSection = (): TemplateResult => html`
  <section class="resource-section">
    <h2>Controls with names</h2>
    <p>More controls get theirs in later versions. Until then, <code>::part()</code> reaches the parts of every control.</p>
    <table class="api-table">
      <thead>
        <tr><th scope="col">Element</th><th scope="col">Names</th></tr>
      </thead>
      <tbody>
        ${restylable.map(({ tag, families }) => {
          const page = controls.find((c) => c.tags.includes(tag))!;
          return html`<tr>
            <td><a href="#/${page.id}/api"><code class="api-name">&lt;${tag}&gt;</code></a></td>
            <td>${families.map((name, i) => html`${i ? ', ' : ''}<code>--win-${name}-*</code>`)}</td>
          </tr>`;
        })}
      </tbody>
    </table>
  </section>
`;

const iconSection = (): TemplateResult => html`
  <section class="resource-section">
    <h2>Icons on every system</h2>
    <p>
      Press one to copy its character for HTML and XAML. The
      <a href="https://learn.microsoft.com/windows/apps/design/iconography/segoe-fluent-icons-font">list of all Segoe icons</a>
      is Microsoft's.
    </p>
    ${iconGroups.map(
      ([title, list]) => html`
        <h3>${title}</h3>
        <div class="icons">
          ${list.map(([name, code]) => {
            const text = `&#x${code.toString(16).toUpperCase()};`;
            return html`<button class="icon-tile win-focus-ring" type="button" @click=${(e: Event) => copyIcon(e, text)}>
              <span class="glyph" aria-hidden="true">${glyph(code)}</span>
              <span class="icon-name">${name}</span>
              <code>${text}</code>
            </button>`;
          })}
        </div>
      `,
    )}
  </section>
`;

async function copyIcon(e: Event, text: string): Promise<void> {
  const code = (e.currentTarget as HTMLElement).querySelector('code')!;
  await navigator.clipboard.writeText(text);
  code.toggleAttribute('data-copied', true);
  setTimeout(() => code.toggleAttribute('data-copied', false), 1500);
}

/** Text with `code` in backticks, as the manifest has it. */
const prose = (text: string): Array<string | TemplateResult> =>
  text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? html`<code>${part}</code>` : part));

/** An element's description: paragraphs, and code between ``` fences. */
const description = (text: string): TemplateResult[] =>
  text.split(/```(\w+)\n([\s\S]*?)\n```/).flatMap((part, i, all) => {
    if (i % 3 === 1) return [];
    if (i % 3 === 2) {
      const code = highlight(part, all[i - 1] === 'html' ? 'HTML' : 'JavaScript');
      return [html`<pre class="source-code" tabindex="0" role="group" aria-label="Example"><code>${unsafeHTML(code)}</code></pre>`];
    }
    return part
      .split(/\n{2,}/)
      .filter((t) => t.trim())
      .map((t) => html`<p>${prose(t.trim())}</p>`);
  });

function apiSection(tag: string): TemplateResult | typeof nothing {
  const element = api[tag];
  if (!element) return nothing;
  return html`
    <section class="api">
      <h2><code>&lt;${tag}&gt;</code></h2>
      <p>In React and Vue: <code>&lt;${element.component}&gt;</code></p>
      ${description(element.summary)}
      ${apiTable('Properties', element.properties)} ${apiTable('Methods', element.methods)}
      ${apiTable('Events', element.events)}
      ${apiTable('Slots', element.slots.map((s) => ({ ...s, name: s.name || '(default)' })))}
      ${apiTable('CSS parts', element.parts)} ${apiTable('CSS states', element.states)}
      ${apiTable('CSS properties', element.sizes)}
      ${element.brushes.length
        ? html`<h3>Theme resources</h3>
            <p>
              Another color for one of these restyles the control: on one element, on a part of the page, or on
              <code>:root</code> for all. <a href="#/restyling">How that works</a>
            </p>
            <gallery-resources .items=${brushesOf(tag)}></gallery-resources>`
        : nothing}
    </section>
  `;
}

function apiTable(title: string, entries: ApiEntry[]): TemplateResult | typeof nothing {
  if (!entries.length) return nothing;
  return html`
    <h3>${title}</h3>
    <table class="api-table">
      <thead>
        <tr><th scope="col">Name</th><th scope="col">Description</th></tr>
      </thead>
      <tbody>
        ${entries.map(
          (e) => html`<tr>
            <td>
              <code class="api-name">${e.name}</code>
              ${e.attribute && e.attribute !== e.name ? html`<span class="api-note">attribute <code>${e.attribute}</code></span>` : nothing}
              ${e.readonly ? html`<span class="api-note">read-only</span>` : nothing}
            </td>
            <td>
              ${e.text ? html`<p>${prose(e.text)}</p>` : nothing}
              ${e.type ? html`<p class="api-type"><code>${e.type}</code>${e.default ? html`<span>default <code>${e.default}</code></span>` : nothing}</p>` : nothing}
            </td>
          </tr>`,
        )}
      </tbody>
    </table>
  `;
}
