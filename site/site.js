import { meta, light, dark, winui, cssNames } from '../packages/tokens/dist/js/tokens.mjs';
import { applyAccent, DEFAULT_ACCENT } from '../packages/tokens/dist/js/accent.mjs';

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
  return node;
};
const entries = Object.entries(meta);
const byGroup = (prefix) => entries.filter(([, m]) => m.group === prefix || m.group.startsWith(prefix + '/'));

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } },
};

// --- Theme ---------------------------------------------------------------------
function setTheme(value) {
  const html = document.documentElement;
  if (value === 'system') html.removeAttribute('data-win-theme');
  else html.setAttribute('data-win-theme', value);
  store.set('win-site-theme', value);
}
const savedTheme = store.get('win-site-theme') ?? 'system';
for (const radio of document.querySelectorAll('input[name="theme"]')) {
  radio.checked = radio.value === savedTheme;
  radio.addEventListener('change', () => setTheme(radio.value));
}
setTheme(savedTheme);

// --- Accent: a selection of the Windows accent color grid ----------------------
const ACCENTS = ['#0078d4', '#0063b1', '#8e8cd8', '#744da9', '#881798', '#e3008c', '#e81123', '#d13438',
  '#da3b01', '#f7630c', '#ffb900', '#107c10', '#00b294', '#00b7c3', '#2d7d9a', '#767676'];
const swatches = $('#accent-swatches');
function selectAccent(hex) {
  if (hex.toLowerCase() === DEFAULT_ACCENT.base) {
    // The exact Windows palette rather than a generated one.
    applyAccent(DEFAULT_ACCENT);
  } else {
    applyAccent(hex);
  }
  for (const b of swatches.children) b.setAttribute('aria-pressed', String(b.dataset.hex === hex.toLowerCase()));
  $('#accent-custom').value = hex;
  store.set('win-site-accent', hex);
  refreshLiveValues();
}
// Accent palette rows show the palette in use, not the build's default.
function refreshLiveValues() {
  const cs = getComputedStyle(document.documentElement);
  for (const node of document.querySelectorAll('[data-live-var]')) node.textContent = cs.getPropertyValue(node.dataset.liveVar).trim();
}
for (const hex of ACCENTS) {
  swatches.append(el('button', {
    type: 'button', className: 'accent-swatch', title: hex, ariaLabel: `Accent ${hex}`,
    style: `background:${hex}`, onclick: () => selectAccent(hex),
  }));
  swatches.lastChild.dataset.hex = hex;
}
$('#accent-custom').addEventListener('input', (e) => selectAccent(e.target.value));
selectAccent(store.get('win-site-accent') ?? DEFAULT_ACCENT.base);

// --- Navigation highlight --------------------------------------------------------
const navItems = [...document.querySelectorAll('.nav-item')];
const sections = navItems.map((a) => document.getElementById(a.hash.slice(1)));
const current = (id) => navItems.forEach((a) => (a.hash === `#${id}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
const io = new IntersectionObserver((list) => {
  const visible = list.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
  if (visible[0]) current(visible[0].target.id);
}, { root: $('.content'), rootMargin: '0px 0px -70% 0px' });
sections.forEach((s) => s && io.observe(s));

// --- Overview stats --------------------------------------------------------------
const count = (pred) => entries.filter(([, m]) => pred(m)).length;
for (const [n, label] of [[entries.length, 'tokens'], [count((m) => m.type === 'color'), 'colors'],
  [count((m) => m.themed), 'light/dark pairs'], [Object.keys(winui).length, 'mapped to WinUI keys']]) {
  $('#stats').append(el('div', { className: 'stat win-card' }, el('b', { textContent: n }), el('span', { className: 'win-caption win-text-secondary', textContent: label })));
}

// --- Color -----------------------------------------------------------------------
async function copy(text, button) {
  try {
    await navigator.clipboard.writeText(text);
    const old = button.textContent;
    button.textContent = 'Copied';
    setTimeout(() => { button.textContent = old; }, 900);
  } catch { /* clipboard unavailable */ }
}

const COLOR_GROUPS = ['color/accent', 'color/text', 'color/fill', 'color/stroke', 'color/background', 'color/status',
  'color/elevation-border', 'color/shadow', 'material/mica', 'material/acrylic'];
const groupsHost = $('#color-groups');
for (const group of COLOR_GROUPS) {
  const tokens = entries.filter(([, m]) => m.group === group && m.type === 'color');
  if (!tokens.length) continue;
  const list = el('div', { className: 'win-card token-list' });
  for (const [key, m] of tokens) {
    const name = cssNames[key];
    const swatch = (theme) => {
      const s = el('span', { className: 'swatch', title: `${theme}: ${theme === 'light' ? light[key] : dark[key]}` }, el('span', { style: `background:var(${name})` }));
      s.dataset.winTheme = theme;
      return s;
    };
    const nameBtn = el('button', { type: 'button', className: 'token-name', textContent: name, title: 'Copy' });
    nameBtn.addEventListener('click', () => copy(`var(${name})`, nameBtn));
    const values = el('span', { className: 'token-values', textContent: light[key] === dark[key] ? light[key] : `${light[key]}  /  ${dark[key]}` });
    if (group === 'color/accent') values.dataset.liveVar = name;
    const row = el('div', { className: 'token-row' },
      el('span', { className: 'swatch-pair' }, swatch('light'), swatch('dark')),
      el('span', {}, nameBtn, el('span', { className: 'token-sub win-caption', textContent: winui[key] ?? m.description ?? '' })),
      values);
    row.dataset.search = `${name} ${winui[key] ?? ''}`.toLowerCase();
    list.append(row);
  }
  groupsHost.append(el('div', { className: 'color-group' }, el('h3', { className: 'win-body-strong', textContent: group.replace('/', ' / ') }), list));
}
refreshLiveValues();
$('#color-filter').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  for (const row of groupsHost.querySelectorAll('.token-row')) row.hidden = q && !row.dataset.search.includes(q);
  for (const g of groupsHost.querySelectorAll('.color-group')) g.hidden = !g.querySelector('.token-row:not([hidden])');
});

// --- Typography ------------------------------------------------------------------
const RAMP = [['caption', 'Small'], ['body', 'Text'], ['body-strong', 'Text'], ['body-large', 'Text'], ['body-large-strong', 'Text'],
  ['subtitle', 'Display'], ['title', 'Display'], ['title-large', 'Display'], ['display', 'Display']];
for (const [style, optical] of RAMP) {
  const key = `type${style.replace(/(^|-)(\w)/g, (_, __, c) => c.toUpperCase())}`;
  const [weight, sizes] = light[key].split(' ');
  const label = style.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
  $('#type-ramp').append(el('div', { className: 'ramp-row' },
    el('div', { className: `win-${style}`, textContent: label }),
    el('div', { className: 'win-caption win-text-secondary' },
      el('div', { textContent: `${sizes.replace(/px/g, '')} epx, ${weight === '600' ? 'SemiBold' : 'Regular'}, ${optical}` }),
      el('code', { textContent: `.win-${style}` }))));
}

// --- Geometry ----------------------------------------------------------------------
for (const [key, m] of byGroup('shape/corner-radius')) {
  $('#radius-tiles').append(el('div', { className: 'radius-tile win-caption', style: `border-radius:var(${cssNames[key]})` },
    el('span', {}, el('b', { textContent: light[key] }), el('br'), m.name.replace('corner-radius-', ''))));
}

// --- Elevation --------------------------------------------------------------------
for (const [key, m] of byGroup('elevation')) {
  $('#elevation-stage').append(el('div', { className: 'elevation-card', style: `box-shadow:var(${cssNames[key]})` },
    el('span', { className: 'win-body-strong', textContent: m.name.replace('elevation-', '') }),
    el('code', { className: 'win-caption win-text-secondary', textContent: cssNames[key] })));
}

// --- Motion -----------------------------------------------------------------------
for (const [key, m] of byGroup('motion/duration')) {
  const track = el('div', { className: 'track' }, el('span', { className: 'dot' }));
  track.firstChild.style.transitionDuration = `var(${cssNames[key]})`;
  $('#motion-durations').append(el('div', { className: 'motion-row' },
    el('div', {}, el('div', { className: 'win-body-strong', textContent: `${m.name.replace('duration-', '')}  ${light[key]}` }),
      el('div', { className: 'win-caption win-text-secondary', textContent: winui[key] ?? m.description ?? '' })),
    track,
    el('button', { type: 'button', className: 'site-button', textContent: 'Play', onclick: () => track.classList.toggle('moved') })));
}
for (const [key, m] of byGroup('motion/easing')) {
  const [x1, y1, x2, y2] = light[key].match(/[\d.]+/g).map(Number);
  const W = 160; const H = 120;
  const P = (x, y) => `${x * W},${H - y * H}`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <rect width="${W}" height="${H}" fill="none" stroke="var(--win-divider-stroke-color-default)"/>
    <path d="M${P(0, 0)} L${P(x1, y1)} M${P(1, 1)} L${P(x2, y2)}" stroke="var(--win-text-fill-color-tertiary)" stroke-dasharray="3 3"/>
    <path d="M${P(0, 0)} C${P(x1, y1)} ${P(x2, y2)} ${P(1, 1)}" fill="none" stroke="var(--win-accent-fill-color-default)" stroke-width="2.5"/>
  </svg>`;
  const card = el('div', { className: 'curve win-card' });
  card.innerHTML = svg;
  card.append(el('div', { className: 'win-body-strong', textContent: m.name.replace('easing-', '') }),
    el('code', { className: 'win-caption win-text-secondary', textContent: light[key] }));
  $('#motion-easings').append(card);
}

// --- Spacing and control metrics -------------------------------------------------
for (const [key, m] of byGroup('space')) {
  $('#spacing-scale').append(el('div', { className: 'space-row' },
    el('code', { className: 'win-caption', textContent: cssNames[key] }),
    el('span', { className: 'win-caption win-text-secondary', textContent: light[key] }),
    el('div', { className: 'space-bar', style: `width:var(${cssNames[key]})` })));
}
for (const [key, m] of byGroup('control')) {
  $('#control-metrics').append(el('div', { className: 'metric-row' },
    el('code', { className: 'win-caption', textContent: cssNames[key] }),
    el('span', { className: 'win-body-strong', textContent: light[key] }),
    el('span', { className: 'win-caption win-text-secondary', textContent: `${winui[key] ?? ''}  ${m.description ?? ''}` })));
}

// --- Gallery comparison panes ----------------------------------------------------
for (const pane of document.querySelectorAll('.proof-pane')) pane.append($('#proof-template').content.cloneNode(true));
