import { applyAccent, DEFAULT_ACCENT } from '@winonweb/tokens/accent';
import { html, type TemplateResult } from 'lit';
import { glyph } from './types.js';

const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(`gallery-${key}`);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(`gallery-${key}`, value);
    } catch {
      // No storage, as in a private window: the choice lasts until the page closes.
    }
  },
};

export type Theme = 'system' | 'light' | 'dark';

const savedTheme = (): Theme => {
  const value = store.get('theme');
  return value === 'light' || value === 'dark' ? value : 'system';
};

function setTheme(theme: Theme): void {
  if (theme === 'system') delete document.documentElement.dataset.winTheme;
  else document.documentElement.dataset.winTheme = theme;
  store.set('theme', theme);
}

/** The theme in effect. */
export const currentTheme = (): 'light' | 'dark' => {
  const theme = document.documentElement.dataset.winTheme;
  return theme === 'light' || theme === 'dark' ? theme : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

/** Some of the accent colors that Windows offers. */
const ACCENTS: Array<[name: string, color: string]> = [
  ['Default blue', DEFAULT_ACCENT.base],
  ['Violet red', '#e3008c'],
  ['Red', '#e81123'],
  ['Orange', '#da3b01'],
  ['Gold', '#ffb900'],
  ['Green', '#107c10'],
  ['Teal', '#00b294'],
  ['Purple', '#744da9'],
];

const savedAccent = (): string => ACCENTS.find(([, color]) => color === store.get('accent'))?.[1] ?? DEFAULT_ACCENT.base;

function setAccent(color: string): void {
  applyAccent(color === DEFAULT_ACCENT.base ? DEFAULT_ACCENT : color);
  store.set('accent', color);
}

export function restoreAccent(): void {
  if (savedAccent() !== DEFAULT_ACCENT.base) setAccent(savedAccent());
}

export function settingsPage(refresh: () => void): TemplateResult {
  const theme = savedTheme();
  const accent = savedAccent();
  return html`
    <header class="page-head"><h1>Settings</h1></header>
    <section class="settings">
      <h2>Appearance</h2>
      <win-settings-card icon=${glyph(0xe790)} header="App theme" description="Light, dark, or as your system is set">
        <win-combo-box
          aria-label="App theme"
          @change=${(e: Event) => {
            setTheme((e.target as HTMLSelectElement).value as Theme);
            refresh();
          }}
        >
          <win-combo-box-item value="system" ?selected=${theme === 'system'}>Use system setting</win-combo-box-item>
          <win-combo-box-item value="light" ?selected=${theme === 'light'}>Light</win-combo-box-item>
          <win-combo-box-item value="dark" ?selected=${theme === 'dark'}>Dark</win-combo-box-item>
        </win-combo-box>
      </win-settings-card>
      <win-settings-card icon=${glyph(0xe771)} header="Accent color" description="Every shade of it comes from the one you pick">
        <div class="accents" role="group" aria-label="Accent color">
          ${ACCENTS.map(
            ([name, color]) =>
              html`<button
                class="accent win-focus-ring"
                type="button"
                style="background: ${color}"
                aria-label=${name}
                title=${name}
                aria-pressed=${color === accent ? 'true' : 'false'}
                @click=${() => {
                  setAccent(color);
                  refresh();
                }}
              ></button>`,
          )}
        </div>
      </win-settings-card>
      <h2>About</h2>
      <win-settings-expander
        icon=${glyph(0xe946)}
        header="WinOnWeb"
        description="Tokens and web components that look and behave as WinUI 3"
      >
        <win-settings-card slot="items" header="This site is built with it">
          <span slot="description"
            >The navigation, search box, examples and settings are the components that the gallery shows.</span
          >
        </win-settings-card>
        <win-settings-card slot="items" header="Not a Microsoft product">
          <span slot="description">WinUI, Windows and Fluent are Microsoft's. The values come from its open source projects.</span>
        </win-settings-card>
      </win-settings-expander>
    </section>
  `;
}
