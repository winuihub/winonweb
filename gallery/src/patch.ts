/**
 * Bring live markup from one version of its source to the next, touching only what differs, so
 * that a checked box stays checked when an option changes. Returns false, with nothing
 * changed, when the two have another structure or the live elements are no longer there.
 */
export function patch(live: Node, before: Node, after: Node): boolean {
  const edits: Array<() => void> = [];
  if (!collect(live, before, after, edits)) return false;
  for (const edit of edits) edit();
  return true;
}

function collect(live: Node | undefined, before: Node, after: Node, edits: Array<() => void>): boolean {
  if (before.isEqualNode(after)) return true;
  if (!live || before.nodeName !== after.nodeName || before.childNodes.length !== after.childNodes.length) return false;
  if (before.nodeType !== Node.DOCUMENT_FRAGMENT_NODE && live.nodeName !== before.nodeName) return false;
  if (before instanceof Element && after instanceof Element && live instanceof Element) {
    for (const { name } of [...before.attributes])
      if (!after.hasAttribute(name)) edits.push(() => live.removeAttribute(name));
    for (const { name, value } of [...after.attributes])
      if (before.getAttribute(name) !== value) edits.push(() => live.setAttribute(name, value));
  } else if (before.nodeType === Node.TEXT_NODE && before.nodeValue !== after.nodeValue) {
    edits.push(() => (live.nodeValue = after.nodeValue));
  }
  return [...before.childNodes].every((child, i) => collect(live.childNodes[i], child, after.childNodes[i], edits));
}
