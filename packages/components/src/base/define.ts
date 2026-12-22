/**
 * Whether `tag` can be given to `element`. A tag belongs to the first library on the page that
 * takes it, so when it is someone else's say so: the control would just not work.
 */
export function isFree(tag: string, element: CustomElementConstructor): boolean {
  const taken = customElements.get(tag);
  if (taken && taken !== element) {
    console.warn(
      `WinOnWeb: <${tag}> is already defined, by another library or by a second copy of this one. That one is used.`,
    );
  }
  return !taken;
}
