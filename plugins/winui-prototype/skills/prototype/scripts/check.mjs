#!/usr/bin/env node
/**
 * Finds what a browser ignores without a word: elements, attributes, slots and events that WinOnWeb
 * does not have, and the two mistakes that look right: `title` for a heading, and `checked="false"`.
 * Needs Node and nothing else.
 *
 *   node check.mjs prototype.html [more.html app.js ...]
 *
 * It reads markup and the markup inside scripts. Attributes and slots that a script puts together from
 * pieces are beyond it.
 */
import { readFileSync } from 'node:fs';

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Which file? For example: node check.mjs prototype.html');
  process.exit(2);
}

const { version, elements } = JSON.parse(readFileSync(new URL('elements.json', import.meta.url), 'utf8'));
const tags = Object.keys(elements);
const events = new Set(tags.flatMap((tag) => elements[tag].events));
const byLowercase = new Map([...events].map((name) => [name.replace(/[^a-z]/g, ''), name]));
/** Attributes of every HTML element, with what frameworks add. */
const ANY = /^(id|class|style|slot|title|hidden|tabindex|role|lang|dir|part|is|inert|autofocus|accesskey|name|on\w+|aria-[\w-]+|data-[\w-]+|[@:#*[(v].*)$/;
/** A tag: WinOnWeb's in the first four groups, any other in the last four. */
const OPEN = /<(\/?)(win-[\w-]+)((?:\s+[^\s"'>=/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|<(\/?)([a-z][\w-]*)((?:\s+[^\s"'>=/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>/g;
const ATTRIBUTE = /([^\s"'>=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
/** The browser's own events that a page is likely to use. */
const DOM = /^((dbl|aux)?click|contextmenu|input|beforeinput|change|submit|reset|invalid|select(ionchange|start)?|(before)?toggle|cancel|close|scroll(end)?|wheel|resize|load(end|start|eddata|edmetadata)?|unload|beforeunload|DOMContentLoaded|error|abort|online|offline|storage|message|hashchange|popstate|page(show|hide)|visibilitychange|fullscreenchange|focus(in|out)?|blur|copy|cut|paste|play(ing)?|pause|ended|timeupdate|volumechange|(key|pointer|mouse|touch|drag|drop|transition|animation|composition)\w*|(got|lost)pointercapture|before(print)|afterprint)$/;
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/** The known name that is closest, if one is close. */
function closest(name, names) {
  const distance = (a, b) => {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
      row = next;
    }
    return row[b.length];
  };
  const [best] = names.map((n) => [distance(name, n), n]).sort((a, b) => a[0] - b[0]);
  return best && best[0] <= Math.max(2, name.length / 3) ? `, did you mean \`${best[1]}\`?` : '';
}

let count = 0;
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const blank = (match) => match.replace(/[^\n]/g, ' ');
  const markup = text.replace(/<!--[\s\S]*?-->/g, blank).replace(/<style[\s\S]*?<\/style>/g, blank);
  const problem = (index, message) => {
    count++;
    console.log(`${file}:${text.slice(0, index).split('\n').length}  ${message}`);
  };

  const parents = [];
  for (const match of markup.matchAll(OPEN)) {
    const closing = match[1] ?? match[5];
    const tag = match[2] ?? match[6];
    const rest = match[3] ?? match[7] ?? '';
    const alone = (match[4] ?? match[8]) || VOID.has(tag);
    if (closing) {
      const at = parents.lastIndexOf(tag);
      if (at >= 0) parents.length = at;
      continue;
    }
    const known = elements[tag];
    if (tag.startsWith('win-') && !known) problem(match.index, `there is no <${tag}>${closest(tag, tags)}`);
    for (const [, name, a, b, c] of rest.matchAll(ATTRIBUTE)) {
      const value = a ?? b ?? c ?? '';
      if (name === 'slot' && elements[parents.at(-1)] && !value.includes('$')) {
        const { slots } = elements[parents.at(-1)];
        if (!slots.includes(value)) problem(match.index, `<${parents.at(-1)}> has no slot \`${value}\`${closest(value, slots)}`);
      }
      if (known?.attributes.includes('heading') && name === 'title') problem(match.index, `<${tag}> has its title in \`heading\`: \`title\` is a tooltip`);
      if (known?.flags.includes(name) && value === 'false') problem(match.index, `\`${name}="false"\` still turns it on: leave the attribute out`);
      if (!known || ANY.test(name) || name.includes('$') || known.attributes.includes(name)) continue;
      problem(match.index, `<${tag}> has no attribute \`${name}\`${closest(name, known.attributes)}`);
    }
    if (!alone) parents.push(tag);
  }

  for (const match of text.matchAll(/(?:createElement|whenDefined)\(\s*['"`](win-[\w-]+)['"`]/g)) {
    if (!elements[match[1]]) problem(match.index, `there is no <${match[1]}>${closest(match[1], tags)}`);
  }

  // `selectionChanged` and `selection-changed` are never fired: the events are in lowercase.
  const own = new Set([...text.matchAll(/new (?:Custom)?Event\(\s*['"`]([\w:-]+)['"`]/g)].map((m) => m[1]));
  for (const match of text.matchAll(/addEventListener\(\s*['"`]([\w-]+)['"`]/g)) {
    const real = byLowercase.get(match[1].toLowerCase().replace(/[^a-z]/g, ''));
    if (real === match[1] || own.has(match[1])) continue;
    if (real) problem(match.index, `the event is \`${real}\`, not \`${match[1]}\``);
    else if (!DOM.test(match[1])) problem(match.index, `no control has an event \`${match[1]}\`${closest(match[1], [...events])}`);
    else if (match[1] === 'selectionchange' && !/document\.$/.test(text.slice(0, match.index))) problem(match.index, 'the event is `selectionchanged`, not `selectionchange`');
  }
}
console.log(count ? `${count} to fix (WinOnWeb ${version})` : `All elements, attributes, slots and events are WinOnWeb's (${version}).`);
process.exitCode = count ? 1 : 0;
