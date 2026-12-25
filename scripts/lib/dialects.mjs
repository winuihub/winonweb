/**
 * How the guides in the npm packages write a control: as HTML in @winonweb/components, as JSX in
 * @winonweb/react and as a template in @winonweb/vue. The gallery's examples are HTML, and become the others here.
 */
import { COMMON, dedent, plain, visible, WORDS } from './guide.mjs';

const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const camel = (name) => name.replace(/-(\w)/g, (_, c) => c.toUpperCase());
const inverted = (m) => m.type?.text === 'boolean' && m.default === 'true' && Boolean(m.attribute);
const code = (text) => `\`${text}\``;

// --- The markup of an example --------------------------------------------------------------

const VOID = new Set(['br', 'hr', 'img', 'input']);
const TAG = /<!--[\s\S]*?-->|<(\/?)([\w-]+)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>/g;

/** @typedef {{ tag: string, attributes: [string, string | true][], children: (Node | string)[] }} Node */

/** The markup as a tree. The examples have no unquoted attributes, and close every element. */
function parse(html) {
  const top = { tag: '', attributes: [], children: [] };
  const open = [top];
  const text = (value) => {
    const line = value.replace(/\s+/g, ' ');
    if (line.trim()) open.at(-1).children.push(line);
  };
  let end = 0;
  for (const match of html.matchAll(TAG)) {
    text(html.slice(end, match.index));
    end = match.index + match[0].length;
    const [, closing, tag, rest, alone] = match;
    if (!tag) continue;
    if (closing) {
      if (open.pop().tag !== tag) throw new Error(`</${tag}> closes nothing in: ${html}`);
      continue;
    }
    const attributes = [...rest.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map(([, name, value]) => [name, value === undefined ? true : value]);
    const node = { tag, attributes, children: [] };
    open.at(-1).children.push(node);
    if (!alone && !VOID.has(tag)) open.push(node);
  }
  text(html.slice(end));
  if (open.length > 1) throw new Error(`<${open.at(-1).tag}> is not closed in: ${html}`);
  return top;
}

/** Without what only the gallery needs: the line that says what happened, and a box around it all. */
function trim(node) {
  const says = (n) => typeof n === 'object' && (n.tag === 'output' || (n.tag === 'p' && n.children.length === 1 && says(n.children[0])));
  node.children = node.children.filter((n) => !says(n));
  const [only] = node.children;
  return node.children.length === 1 && only.tag === 'div' ? trim(only) : node;
}

/** @param {(node: Node) => string} start What opens an element, without its `>`. */
function print(nodes, start, name, indent = '') {
  return nodes
    .map((node) => {
      if (typeof node === 'string') return indent + node.trim();
      const open = `${indent}<${start(node)}`;
      if (!node.children.length) return `${open} />`;
      const inline = node.children.every((n) => typeof n === 'string') && `${open}>${node.children.join('').trim()}</${name(node.tag)}>`;
      if (inline && inline.length < 110) return inline;
      return `${open}>\n${print(node.children, start, name, `${indent}  `)}\n${indent}</${name(node.tag)}>`;
    })
    .join('\n');
}

const decode = (text) =>
  text.replace(/&(?:#x([\da-f]+)|(quot|amp|lt|gt));/gi, (_, hex, word) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : { quot: '"', amp: '&', lt: '<', gt: '>' }[word]));
/** For a script: a character of the icon font as its code. */
const literal = (text) => `'${text.replace(/['\\]/g, '\\$&').replace(/[\uE000-\uF8FF]/g, (c) => `\\u${c.charCodeAt(0).toString(16).toUpperCase()}`)}'`;

// --- The languages -------------------------------------------------------------------------

/** `value` and `checked` as attributes are where a field starts. In React and Vue they are the property of that name. */
const fieldFor = (d, attribute) => {
  const fields = d?.members.filter((m) => m.kind === 'field') ?? [];
  return fields.find((m) => m.name === camel(attribute)) ?? fields.find((m) => m.attribute === attribute);
};
const property = (elements, tag, attribute) => fieldFor(elements.get(tag), attribute);

function react(elements, controls) {
  const name = (tag) => controls.get(tag)?.name ?? tag;
  const HTML = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex' };
  const style = (value) =>
    `{{ ${value
      .split(';')
      .filter((rule) => rule.trim())
      .map((rule) => {
        const [key, ...rest] = rule.split(':');
        const text = rest.join(':').trim();
        return `${camel(key.trim())}: ${/^\d+px$/.test(text) ? parseInt(text) : literal(text)}`;
      })
      .join(', ')} }}`;
  const start = ({ tag, attributes }) =>
    [
      name(tag),
      ...attributes.map(([attribute, value]) => {
        const m = property(elements, tag, attribute);
        if (attribute === 'style') return `style=${style(value)}`;
        if (!m) return `${HTML[attribute] ?? attribute}${value === true ? '' : `="${value}"`}`;
        if (value === true) return inverted(m) ? `${m.name}={false}` : m.name;
        if (m.type?.text?.startsWith('number')) return `${m.name}={${value}}`;
        const text = decode(value);
        return /["\uE000-\uF8FF]/.test(text) ? `${m.name}={${literal(text)}}` : `${m.name}="${value}"`;
      }),
    ].join(' ');
  return {
    language: 'jsx',
    element: (tag) => name(tag),
    property: (m) => m.name,
    off: (m) => `${m.name}={false}`,
    event: (e) => e.handler,
    slot: (s) => `slot="${s}"`,
    method: (m) => m,
    example: (html) => print(trim(parse(html)).children, start, name),
    imports: (list) => `import { ${list.map((c) => c.name).join(', ')} } from '@winonweb/react';`,
    /** What keeps a value of the page and of the control the same. */
    state: (c) =>
      Object.values(c.models).map(([prop, ...after]) => {
        const handlers = after.map((event) => c.events.find((e) => e.name === event).handler);
        const other = handlers.length > 1 ? `, and in ${handlers.slice(1).map(code).join(' and ')}` : '';
        return `- State \`${prop}\`: pass \`${prop}={it}\`, and set it in \`${handlers[0]}={(e) => setIt(e.currentTarget.${prop})}\`${other}.`;
      }),
  };
}

function vue(elements, controls) {
  const name = (tag) => controls.get(tag)?.name ?? tag;
  const start = ({ tag, attributes }) =>
    [
      name(tag),
      ...attributes.map(([attribute, value]) => {
        const m = property(elements, tag, attribute);
        const key = m ? kebab(m.name) : attribute;
        if (value === true) return m && inverted(m) ? `:${key}="false"` : key;
        return `${key}="${value}"`;
      }),
    ].join(' ');
  /** What has a `slot` in HTML is in a template of Vue's. */
  const slots = (node) => {
    if (typeof node === 'string' || node.tag === 'template') return node;
    const children = [];
    for (const child of node.children.map(slots)) {
      const slot = typeof child === 'object' && controls.has(node.tag) && child.attributes.find(([key]) => key === 'slot')?.[1];
      if (!slot) {
        children.push(child);
        continue;
      }
      child.attributes = child.attributes.filter(([key]) => key !== 'slot');
      const last = children.at(-1);
      if (last?.tag === 'template' && last.attributes[0][0] === `#${slot}`) last.children.push(child);
      else children.push({ tag: 'template', attributes: [[`#${slot}`, true]], children: [child] });
    }
    // A template beside other content needs that in one too.
    return { ...node, children };
  };
  return {
    language: 'vue',
    element: (tag) => name(tag),
    property: (m) => kebab(m.name),
    off: (m) => `:${kebab(m.name)}="false"`,
    event: (e) => `@${kebab(e.camel)}`,
    slot: (s) => `#${s}`,
    method: (m) => m,
    example: (html) => print(trim(parse(html)).children.map(slots), start, name),
    imports: (list) => `import { ${list.map((c) => c.name).join(', ')} } from '@winonweb/vue';`,
    state: (c) =>
      Object.entries(c.models).map(([key, [prop]]) => `- State: \`v-model${key === 'modelValue' ? '' : `:${kebab(key)}`}\` binds \`${kebab(prop)}\`.`),
  };
}

function html() {
  return {
    language: 'html',
    element: (tag) => `<${tag}>`,
    property: (m) => m.attribute ?? m.name,
    off: (m) => m.attribute,
    event: (e) => e.name,
    slot: (s) => s,
    method: (m) => m,
    example: (text) => dedent(text),
    imports: (list) => [...new Set(list.map((c) => `import '@winonweb/components/${c.entry}.js';`))].join('\n'),
    state: () => [],
  };
}

/** @param {'react' | 'vue' | 'components'} name */
export function dialect(name, elements, controls) {
  const byTag = new Map(controls.map((c) => [c.tag, c]));
  return { name, controls: byTag, ...(name === 'react' ? react(elements, byTag) : name === 'vue' ? vue(elements, byTag) : html()) };
}

// --- A guide -------------------------------------------------------------------------------

/**
 * The names in a description, which are HTML's, in the language of the guide.
 * @param d The element, and `page` all elements of its guide: an item's description may name an event of its list.
 */
function translate(description, d, page, words, language) {
  // The name in XAML is no news to a web developer: "WinUI Minimum", "WinUI IsWrapEnabled: stepping past...".
  const text = description.replace(/^WinUI [A-Z]\w+: (.)/, (_, first) => first.toUpperCase()).replace(/^WinUI (?=[A-Z]\w+[.,])/, '');
  if (language.name === 'components') return text;
  const own = new Map();
  for (const element of [...page.filter((other) => other !== d), d]) {
    for (const e of language.controls.get(element.tagName).events) own.set(e.name, language.event(e));
    for (const { attribute } of element.members.filter((m) => m.kind === 'field' && m.attribute)) {
      const m = fieldFor(element, attribute);
      own.set(attribute, inverted(m) && attribute !== m.name ? language.off(m) : language.property(m));
      if (!inverted(m)) own.set(m.name, language.property(m));
    }
  }
  const events = new Map(page.flatMap((element) => language.controls.get(element.tagName).events.map((e) => [e.name, language.event(e)])));
  return text
    .replace(/ ?(?:Reflects as |Attribute: `(?!no-))[^.]*\./g, '')
    .replace(/\b(?:The attribute|Attribute:) (?=`no-)/g, '')
    // How a field in a form starts, which the attribute says: here there is only the property.
    .replace(/ ?(The attribute is|The `[\w-]+` attribute sets it and is what)[^.;]*?(?:, and an item [^.]*)?(?:; [^.]*)?\./g, '')
    // An element in a slot, as `<win-settings-card slot="items">`.
    .replace(/`<(win-[\w-]+) slot="([\w-]+)">`/g, (all, tag, slot) => (language.controls.has(tag) ? `${code(language.element(tag))} in the slot ${code(slot)}` : all))
    .replace(/`<?(win-[\w-]+)>?`/g, (all, tag) => (language.controls.has(tag) ? code(language.element(tag)) : all))
    .replace(/`([\w-]+)="([\w-]+)"`/g, (all, name, value) => (own.has(name) ? `\`${own.get(name)}="${value}"\`` : all))
    .replace(/`([\w-]+)` event/g, (all, name) => (events.has(name) ? `\`${events.get(name)}\` event` : all))
    .replace(/(\b[Tt]he )?`([\w-]+)`( attribute)?(?! event)/g, (all, the = '', word, attribute = '') => {
      if (!own.has(word) || (words.has(word) && !attribute)) return all;
      const name = code(own.get(word));
      // "The `no-close` attribute turns it off": there is no such attribute here, but a value.
      return name.includes('=') ? name : the + name;
    })
    .replace(language.name === 'react' ? /&#x([\dA-F]{4});/g : /\\u([\dA-F]{4})/g, (_, hex) => (language.name === 'react' ? `\\u${hex}` : `&#x${hex};`));
}

const sentences = (text) => text.split(/(?<=\.) (?=[A-Z`])/);

/**
 * The guide to a page of the gallery, which has one control and its items.
 * @param {string | undefined} own An example written for this language, in place of the gallery's.
 */
export function packageGuide(control, elements, values, language, version, own) {
  const used = control.tags.map((tag) => language.controls.get(tag));
  const out = [
    `# ${control.name}`,
    `WinOnWeb ${version}. Written by a script: do not edit.`,
    control.about.split(/(?<=\.) /).filter((s) => !/gallery|every example here/i.test(s)).join(' '),
    `\`\`\`js\n${language.imports(used)}\n\`\`\``,
  ];
  const page = control.tags.map((tag) => elements.get(tag));
  const choices = (m) => values.get((m.type?.text ?? '').replace(' | undefined', '')) ?? [...(m.type?.text ?? '').matchAll(/'([^']+)'/g)].map((x) => x[1]);
  for (const tag of control.tags) {
    const d = elements.get(tag);
    const c = language.controls.get(tag);
    const say = (text, m) => translate(plain(text), d, page, new Set(m ? choices(m) : []), language);
    const settable = new Set(c.props.map((p) => p.name));
    const rows = [];
    const later = [];
    // `label` is an accessible name everywhere but on the commands of a bar, where it shows.
    const mine = (m) => !(COMMON.has(m.name) || (m.name === 'defaultSelected' && language.name !== 'components')) || (m.name === 'label' && tag.startsWith('win-app-bar'));
    for (const m of d.members.filter(visible).filter(mine)) {
      if (m.kind === 'method') {
        later.push(`- method \`${m.name}(${(m.parameters ?? []).map((p) => p.name).join(', ')})\`: ${say(m.description)}`);
        continue;
      }
      if (WORDS.test(m.name) && m.name !== 'label') continue;
      const type = (m.type?.text ?? '').replace(' | undefined', '');
      const words = choices(m);
      // In HTML an attribute turns these off, and each comment says so in its own words: the row says it the same way for all.
      const off = language.name === 'components' && inverted(m);
      const text = off ? sentences(say(m.description, m)).filter((s) => !s.includes(`\`${m.attribute}\``) && !/^Default true/.test(s)).join(' ') : say(m.description, m);
      const unsaid = words.some((w) => !text.includes(`\`${w}\``)) ? ` One of ${words.map(code).join(', ')}.` : '';
      const start = m.default && !/^(undefined|null|false|''|NaN|-?Number)/.test(m.default) && type !== 'boolean' && !/\bdefault\b/i.test(text) ? ` Default ${m.default}.` : '';
      const on = off ? ' On by default: this attribute turns it off.' : inverted(m) && !text.includes(language.off(m)) ? ` On by default: ${code(language.off(m))} turns it off.` : '';
      const row = `: ${text}${unsaid}${start}${on}`;
      if (m.readonly || !settable.has(m.name)) later.push(`- read \`${m.name}\`${row}`);
      else if (language.name === 'components' && !m.attribute) later.push(`- property \`${m.name}\`${row}`);
      else rows.push(`- ${code(language.property(m))}${row}`);
    }
    // React and Vue have the types of their events. For an element TypeScript knows only `Event`.
    const typed = (e) => (language.name === 'components' && /^CustomEvent<\w+>$/.test(e.type) ? `, ${code(e.type)}` : '');
    for (const e of c.events) rows.push(`- event ${code(language.event(e))}${typed(e)}: ${say(e.text)}`);
    for (const s of d.slots ?? []) if (s.name !== 'description') rows.push(`- ${s.name ? `slot ${code(language.slot(s.name))}` : 'content'}: ${say(s.description)}`);
    rows.push(...language.state(c));
    // The comment on the class, after its first line and without its code, which is HTML.
    const notes = (d.summary ?? '')
      .replace(/```[\s\S]*?```/g, '')
      .split(/\n\s*\n/)
      .slice(1)
      // A list keeps its lines; any other paragraph becomes one.
      .map((paragraph) => (/^\s*- /.test(paragraph) ? paragraph.trim().split(/\n\s*(?=- )/).map((item) => say(item)).join('\n') : say(paragraph).replace(/:$/, '.')))
      .filter(Boolean);
    out.push(`## \`${language.element(tag)}\``, ...notes, rows.join('\n') || 'Nothing to set.');
    if (later.length) out.push(`On the element itself${{ react: ', which is `e.currentTarget` and `ref.current`', vue: ', which is `$event.currentTarget` and `$el` of a template ref' }[language.name] ?? ', from a script'}:`, later.join('\n'));
  }
  if (own) out.push(own);
  else {
    const example = control.examples[0];
    const at = Object.fromEntries((example.options ?? []).map((o) => [o.name, o.value]));
    // The gallery has a class for a character of the icon font.
    const text = (t) => (typeof t === 'function' ? t(at) : (t ?? '')).replaceAll('class="icon"', 'style="font-family: var(--win-font-family-icons)"');
    out.push(`\`\`\`${language.language}\n${language.example(text(example.html))}\n\`\`\``);
    if (example.css) out.push(`\`\`\`css\n${dedent(text(example.css))}\n\`\`\``);
    if (language.name === 'components' && example.js) out.push(`\`\`\`js\n${dedent(text(example.js))}\n\`\`\``);
  }
  return out.join('\n\n');
}
