/**
 * What the React and Vue packages are made from: every control with its properties, events and
 * slots, read from the components' custom-elements.json. Build the components first.
 */
import { readFileSync, readdirSync } from 'node:fs';

const components = new URL('../../packages/components/', import.meta.url);
const read = (path) => readFileSync(new URL(path, components), 'utf8');

/** XAML's names, where they are not the tag's. */
const NAMES = { Checkbox: 'CheckBox', Tooltip: 'ToolTip', RadioGroup: 'RadioButtons' };

/** The words of event names, which HTML writes without capitals. */
const EVENTS = `
  actionButtonClick addTabButtonClick backRequested closeButtonClick closeRequested displayChanged displayModeChanged
  itemClick itemInvoked paneClosed paneClosing paneOpened paneOpening paneToggleRequested primaryButtonClick querySubmitted
  columnResized secondaryButtonClick selectionChanged sorted sorting suggestionChosen tabCloseRequested tabReorder textChanged textSubmitted
  change close closed closing collapsed expanding input invoked open opened
`.trim().split(/\s+/);

/** Public fields that nobody sets on a control in a page. */
const NOT_PROPERTIES = new Set(['role', 'ariaHasPopup', 'ariaOrientation']);

/**
 * What `v-model` binds: a property, and the events after which it may have changed. The first is
 * `v-model` itself, and others are by name, such as `v-model:open`.
 */
const MODELS = {
  AutoSuggestBox: { modelValue: ['value', 'input', 'suggestionchosen'], open: ['open', 'open', 'close'] },
  AppBarToggleButton: { modelValue: ['checked', 'change'] },
  CalendarDatePicker: { modelValue: ['value', 'change'], open: ['open', 'open', 'close'] },
  CalendarView: { modelValue: ['value', 'change'] },
  CheckBox: { modelValue: ['checked', 'change'] },
  CommandBar: { open: ['open', 'open', 'close'] },
  ComboBox: { modelValue: ['value', 'change'], open: ['open', 'open', 'close'] },
  ContentDialog: { open: ['open', 'opened', 'closed'] },
  DatePicker: { modelValue: ['value', 'change'], open: ['open', 'open', 'close'] },
  Expander: { expanded: ['expanded', 'expanding', 'collapsed'] },
  Flyout: { open: ['open', 'open', 'close'] },
  GridView: { modelValue: ['selectedIndex', 'selectionchanged'] },
  InfoBar: { open: ['open', 'closed'] },
  ListView: { modelValue: ['selectedIndex', 'selectionchanged'] },
  MenuFlyout: { open: ['open', 'open', 'close'] },
  MenuFlyoutItem: { modelValue: ['checked', 'change'] },
  NavigationView: { paneOpen: ['paneOpen', 'paneopened', 'paneclosed'] },
  NumberBox: { modelValue: ['value', 'change'] },
  PasswordBox: { modelValue: ['value', 'input'] },
  PropertySizer: { modelValue: ['value', 'input'] },
  RadioButtons: { modelValue: ['value', 'change'] },
  RatingControl: { modelValue: ['value', 'change'] },
  Segmented: { modelValue: ['selectedIndex', 'selectionchanged'] },
  SelectorBar: { modelValue: ['selectedIndex', 'selectionchanged'] },
  SettingsExpander: { expanded: ['expanded', 'expanding', 'collapsed'] },
  Slider: { modelValue: ['value', 'input'] },
  TableView: { modelValue: ['selectedItem', 'selectionchanged'] },
  TabView: { modelValue: ['selectedIndex', 'selectionchanged'] },
  TeachingTip: { open: ['open', 'closed'] },
  TextBox: { modelValue: ['value', 'input'] },
  TimePicker: { modelValue: ['value', 'change'], open: ['open', 'open', 'close'] },
  ToggleButton: { modelValue: ['checked', 'change'] },
  ToggleSplitButton: { modelValue: ['checked', 'change'] },
  ToggleSwitch: { modelValue: ['checked', 'change'] },
  ToolTip: { open: ['open', 'open', 'close'] },
};

const capital = (word) => word[0].toUpperCase() + word.slice(1);
const fail = (message) => {
  throw new Error(`scripts/lib/controls.mjs: ${message}`);
};

/** The entry file that registers each tag: `win-list-view-item` is in `list-view`. */
function entries() {
  const found = new Map();
  for (const file of readdirSync(new URL('src/', components)).filter((f) => f.endsWith('.ts') && f !== 'index.ts'))
    for (const [, tag] of read(`src/${file}`).matchAll(/customElements\.define\('([^']+)'/g)) found.set(tag, file.slice(0, -3));
  return found;
}

/** The names that the components export, for the types of events. */
function exported() {
  return new Set(
    readdirSync(new URL('src/', components))
      .filter((f) => f.endsWith('.ts'))
      .flatMap((f) => [...read(`src/${f}`).matchAll(/export (?:type )?\{([^}]+)\}/g)])
      .flatMap((m) => m[1].split(',').map((name) => name.trim()))
      .filter(Boolean),
  );
}

/**
 * @returns {Array<{ entry: string, tag: string, element: string, name: string, summary: string,
 *   props: Array<{ name: string, type: 'boolean' | 'number' | 'other' }>, slots: string[],
 *   events: Array<{ name: string, camel: string, handler: string, type: string, types: string[], text: string }>,
 *   models: Record<string, string[]> }>}
 */
export function readControls() {
  const entry = entries();
  const types = exported();
  const { modules } = JSON.parse(read('custom-elements.json'));
  const controls = modules
    .flatMap((m) => m.declarations ?? [])
    .filter((d) => d.tagName)
    .map((d) => {
      const base = d.name.replace(/^Win/, '');
      const name = NAMES[base] ?? base;
      const attributes = new Set((d.attributes ?? []).map((a) => a.fieldName ?? a.name));
      const props = (d.members ?? [])
        .filter(
          (m) =>
            m.kind === 'field' && !m.static && !m.readonly && (m.privacy ?? 'public') === 'public' &&
            !/^[_#]/.test(m.name) && !NOT_PROPERTIES.has(m.name) && (attributes.has(m.name) || m.description),
        )
        .map((m) => {
          const type = (m.type?.text ?? '').replace(/ \| undefined$/, '');
          return { name: m.name, type: type === 'boolean' || type === 'number' ? type : 'other' };
        });

      // A click is the element's own, which the frameworks handle already.
      const events = (d.events ?? [])
        .filter((e) => e.name !== 'click')
        .map((e) => {
          const camel = EVENTS.find((word) => word.toLowerCase() === e.name) ?? fail(`write the event ${e.name} of ${name} in EVENTS`);
          let type = e.type?.text ?? 'Event';
          if (type === 'CustomEvent') type = `CustomEvent<${base}${capital(camel)}Detail>`;
          const used = [...type.replace(/\w+:/g, '').matchAll(/\b[A-Z]\w+/g)].map((m) => m[0]).filter((t) => !/^(Custom)?Event$/.test(t));
          for (const t of used) if (!types.has(t)) fail(`${t}, of the event ${e.name} of ${name}, is not exported`);
          return { name: e.name, camel, handler: `on${capital(camel)}`, type, types: used, text: e.description ?? '' };
        });

      const models = MODELS[name] ?? {};
      for (const [prop, ...after] of Object.values(models)) {
        if (!props.some((p) => p.name === prop)) fail(`${name} has no property ${prop}`);
        for (const event of after) if (!events.some((e) => e.name === event)) fail(`${name} has no event ${event}`);
      }
      return {
        entry: entry.get(d.tagName) ?? fail(`nothing registers ${d.tagName}`),
        tag: d.tagName,
        element: d.name,
        name,
        summary: d.summary ?? '',
        props,
        events,
        slots: (d.slots ?? []).map((s) => s.name || 'default'),
        models,
      };
    });
  for (const name of Object.keys(MODELS)) if (!controls.some((c) => c.name === name)) fail(`there is no ${name}`);
  return controls.sort((a, b) => (a.name < b.name ? -1 : 1));
}

/** The controls by the file they are in: `['list-view', [ListView, ListViewGroup, ListViewItem]]`. */
export function byEntry(controls) {
  const files = new Map();
  for (const c of controls) files.set(c.entry, [...(files.get(c.entry) ?? []), c]);
  return [...files].sort(([a], [b]) => (a < b ? -1 : 1));
}

/** A doc comment, on one line or several. */
export const comment = (text, indent = '') => {
  const lines = text.replaceAll('*/', '*\\/').split('\n');
  return lines.length === 1 ? `${indent}/** ${lines[0]} */` : `${indent}/**\n${lines.map((l) => `${indent} * ${l}`.trimEnd()).join('\n')}\n${indent} */`;
};
