/** Code for the source viewer: indentation, attributes and colors. */

export type Language = 'HTML' | 'CSS' | 'JavaScript';

/** Remove the first and last line break and the indentation that all lines share. */
export function dedent(text: string): string {
  const lines = text.replace(/^[ \t]*\n/, '').trimEnd().split('\n');
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.search(/\S/)));
  return lines.map((l) => l.slice(Number.isFinite(indent) ? indent : 0)).join('\n');
}

/** Attributes for a tag, each with a space before it. `true` is a bare attribute; `false`, '' and undefined leave it out. */
export function attrs(values: Record<string, string | number | boolean | undefined>): string {
  return Object.entries(values)
    .filter(([, v]) => v !== false && v !== undefined && v !== '')
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${escape(String(v)).replaceAll('"', '&quot;')}"`))
    .join('');
}

export const escape = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const span = (kind: string, text: string): string => `<span class="tok-${kind}">${escape(text)}</span>`;

/** Replace every match, and escape what lies between. */
function tokens(text: string, pattern: RegExp, render: (match: RegExpMatchArray) => string): string {
  let out = '';
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    out += escape(text.slice(end, match.index)) + render(match);
    end = match.index + match[0].length;
  }
  return out + escape(text.slice(end));
}

const TAG = /<!--[\s\S]*?-->|(<\/?)([\w-]+)((?:\s+[\w:-]+(?:="[^"]*")?)*)(\s*\/?>)/g;
const ATTRIBUTE = /([\w:-]+)(?:(=)("[^"]*"))?/g;
const JS =
  /(\/\/.*|\/\*[\s\S]*?\*\/)|('(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(const|let|new|return|if|else|for|of|await|async|function|import|from|true|false|null)\b/g;
const CSS = /(\/\*[\s\S]*?\*\/)|([\w-]+)(\s*:\s*)([^;{}]+)(;)/g;

/** The code as HTML, with its tokens in spans. */
export function highlight(code: string, language: Language): string {
  if (language === 'HTML')
    return tokens(code, TAG, ([all, open, name, rest, close]) =>
      open
        ? escape(open) +
          span('tag', name) +
          tokens(rest, ATTRIBUTE, ([, attr, eq, value]) => span('attr', attr) + (eq ? eq + span('string', value) : '')) +
          escape(close)
        : span('comment', all),
    );
  if (language === 'CSS')
    return tokens(code, CSS, ([all, comment, name, colon, value, end]) =>
      comment ? span('comment', all) : span('attr', name) + colon + span('string', value) + end,
    );
  return tokens(code, JS, ([all, comment, string]) => span(comment ? 'comment' : string ? 'string' : 'tag', all));
}
