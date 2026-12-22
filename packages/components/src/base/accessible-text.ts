/** Icon fonts use the private use area. */
const ICON = /\p{Co}/gu;
const NOT_TEXT = '[slot="flyout"], win-tooltip, [hidden], [aria-hidden="true"], style, script';

/** What the element is called: its own `aria-label`, or else its text. */
export function accessibleText(el: Element, skip?: Element): string {
  const own = el.getAttribute('aria-label')?.trim();
  return own || textOf(el, skip);
}

/** Its text, without icon glyphs, its flyout and tooltip, and `skip` (a control inside its own label). */
function textOf(el: Element, skip?: Element): string {
  let text = '';
  for (const node of el.childNodes) {
    if (node instanceof Text) text += node.data;
    else if (node instanceof Element && node !== skip && !node.matches(NOT_TEXT)) text += ` ${accessibleText(node, skip)} `;
  }
  return text.replace(ICON, '').replace(/\s+/g, ' ').trim();
}

/** The text of the elements that an ARIA attribute names by id, such as `aria-labelledby`. */
export function referencedText(el: Element, attribute: 'aria-labelledby' | 'aria-describedby'): string {
  const root = el.getRootNode() as Document | ShadowRoot;
  const ids = (el.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean);
  return ids
    .map((id) => root.getElementById?.(id))
    .map((e) => (e ? accessibleText(e) : ''))
    .filter(Boolean)
    .join(' ');
}
