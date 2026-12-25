#!/usr/bin/env node
/**
 * Runs axe over the gallery: every page in light, dark and high contrast, and again with each menu,
 * list, dialog and tip of its examples open. Build first, then: `npm run check:a11y`, or with the pages
 * to look at: `npm run check:a11y -- combo-box tab-view`.
 *
 * It also presses "Show in dark" and "Show in light": a theme on a part of the page can work in the
 * source and not in a build, which rewrites the tokens' `light-dark()`.
 *
 * It finds what a program can: names, roles, states, contrast. How a control sounds and whether its keys
 * make sense needs a person: docs/screen-reader.md.
 */
import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const dist = fileURLToPath(new URL('../gallery/dist/', import.meta.url));
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const MODES = [
  ['light', { colorScheme: 'light' }],
  ['dark', { colorScheme: 'dark' }],
  ['high contrast', { colorScheme: 'dark', forcedColors: 'active' }],
];

const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  const file = dist + (path === '/' ? 'index.html' : path.slice(1));
  if (path.includes('..') || !existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const address = `http://127.0.0.1:${server.address().port}/`;

/**
 * In the page: what is wrong, as [rule, help, element, why]. The swatches show a color as it is, also a disabled one.
 * An item with items in it is named by its own text, not theirs, which axe takes for a name that misses text.
 */
const look = () =>
  window.axe
    .run({ exclude: ['gallery-resources .swatch'] }, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'], resultTypes: ['violations'] })
    .then(({ violations }) =>
      violations.flatMap((v) => v.nodes.filter((n) => v.id !== 'label-content-name-mismatch' || !/win-(tree-view|menu-bar)-item[^ ]*$/.test(n.target.flat().at(-1))).map((n) => [v.id, v.help, n.target.flat().join(' >> '), n.failureSummary.split('\n').slice(1).join('; ').trim()])),
    );

/** In the page: everything open in the top layer, through shadow roots. */
const open = () => {
  const all = (root) => [...root.querySelectorAll('*')].flatMap((el) => [el, ...(el.shadowRoot ? all(el.shadowRoot) : [])]);
  return all(document).filter((el) => el.matches(':popover-open, dialog[open], .popup.open') && el.checkVisibility()).length;
};

/** What may open something, in the examples of a page. Playwright looks through shadow roots. */
const OPENERS = [
  'win-button', 'win-hyperlink-button', 'win-drop-down-button', 'win-combo-box', 'win-auto-suggest-box',
  'win-number-box', 'win-split-button [part="secondary"]', 'win-toggle-split-button [part="secondary"]',
  'win-breadcrumb-bar [part="more"]', 'win-navigation-view-item', 'win-date-picker', 'win-time-picker',
  'win-calendar-date-picker', 'win-command-bar [part="more"]', 'win-menu-bar-item [part="base"]',
].map((s) => `.sample ${s}`).join(', ');

const MUST_OPEN = [
  'win-button', 'win-drop-down-button', 'win-combo-box', 'win-auto-suggest-box', 'win-number-box', 'win-split-button',
  'win-toggle-split-button', 'win-breadcrumb-bar', 'win-navigation-view-item', 'win-menu-flyout-sub-item',
  'win-date-picker', 'win-time-picker', 'win-calendar-date-picker', 'win-command-bar', 'win-menu-bar-item',
];

const browser = await chromium.launch();
const found = new Map();
const opened = new Map();
const unthemed = [];
let looks = 0;

async function check(page, where) {
  looks++;
  for (const [rule, help, target, why] of await page.evaluate(look)) {
    const key = `${rule}|${target}|${why}`;
    if (!found.has(key)) found.set(key, { rule, help, target, why, where: [] });
    found.get(key).where.push(where);
  }
}

const wanted = process.argv.slice(2);
await Promise.all(MODES.map(async ([mode, options]) => {
  const context = await browser.newContext({ ...options, reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
  await context.addInitScript({ path: axe });
  const page = await context.newPage();
  await page.goto(address);
  const controls = await page.$$eval('.card', (cards) => [...new Set(cards.map((c) => c.getAttribute('href').slice(2)))]);
  if (mode !== 'high contrast') {
    const colors = () => page.$eval('.example-frame', (el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color].join(' on '));
    await page.goto(`${address}?theme#/button`);
    const own = await colors();
    await page.locator('.page-bar win-button').click();
    await page.waitForTimeout(100);
    if ((await colors()) === own) unthemed.push(mode);
  }
  const pages = wanted.length ? wanted : ['', 'settings', 'category/text', 'button/api', ...controls];
  for (const path of pages) {
    await page.goto(`${address}?${path}#/${path}`);
    await page.waitForTimeout(150);
    await check(page, `${path || 'home'}, ${mode}`);

    const openers = page.locator(OPENERS);
    const before = await page.evaluate(open);
    for (let i = 0; i < (await openers.count()); i++) {
      const opener = openers.nth(i);
      if (!(await opener.isVisible()) || !(await opener.isEnabled())) continue;
      await opener.evaluate((el) => el.localName === 'win-number-box' && (el.spinButtons = 'compact'));
      await opener.click({ timeout: 2000 }).catch(() => {});
      const name = await opener.evaluate((el) => (el.getRootNode().host ?? el).localName);
      if (name === 'win-auto-suggest-box') await page.keyboard.type('o');
      // Any button or item may open nothing. The others always do, so give them the time.
      for (let wait = 0; wait < (['win-button', 'win-hyperlink-button', 'win-navigation-view-item'].includes(name) ? 150 : 1500); wait += 50) {
        await page.waitForTimeout(50);
        if ((await page.evaluate(open)) > before) break;
      }
      await page.waitForTimeout(100);
      const now = await page.evaluate(open);
      if (now > before) {
        opened.set(name, (opened.get(name) ?? 0) + 1);
        await check(page, `${path} with ${name} ${i + 1} open, ${mode}`);
        // A menu in the menu.
        const sub = page.locator('.sample win-menu-flyout-sub-item').first();
        if ((await sub.count()) && (await sub.isVisible())) {
          await sub.click();
          await page.waitForTimeout(150);
          if ((await page.evaluate(open)) > now) {
            opened.set('win-menu-flyout-sub-item', (opened.get('win-menu-flyout-sub-item') ?? 0) + 1);
            await check(page, `${path} with a submenu open, ${mode}`);
          }
        }
      }
      // A fresh page, so that one example does not change the next.
      await page.goto(`${address}?${path}-${i}#/${path}`);
      await page.waitForTimeout(80);
    }
  }
  await context.close();
}));
await browser.close();
server.close();

const rules = Map.groupBy(found.values(), (f) => f.rule);
for (const [rule, list] of rules) {
  console.log(`\n${rule}: ${list[0].help} (${list.length})`);
  for (const f of list) console.log(`  ${f.target}\n    ${f.why}\n    ${f.where[0]}${f.where.length > 1 ? ` and ${f.where.length - 1} more` : ''}`);
}

// An opener that no longer opens anything would pass without a look.
const silent = wanted.length ? [] : MUST_OPEN.filter((name) => !opened.has(name));
for (const name of silent) console.log(`\n${name}: nothing opened, so it was not checked`);
for (const mode of unthemed) console.log(`\nIn ${mode}, the examples do not change to the other theme`);
console.log(`${found.size ? '\n' : ''}${looks} looks at the gallery (opened: ${[...opened].map(([n, times]) => `${n} ${times}`).join(', ')}), ${found.size || 'no'} problems`);
process.exitCode = found.size || silent.length || unthemed.length ? 1 : 0;
