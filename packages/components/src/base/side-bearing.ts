let context: CanvasRenderingContext2D | null | undefined;
const known = new Map<string, number>();
const MEASURED_AT = 1000;

/**
 * The empty space a font has before a character, in px: 1.1 before a 12px Segoe UI "D". Or
 * after it, with `side: 'right'`.
 *
 * A XAML text with `OpticalMarginAlignment="TrimSideBearings"` starts with the ink of its
 * first letter, so it is drawn this much further left than a browser draws it.
 */
export function sideBearing(character: string | undefined, element: Element, side: 'left' | 'right' = 'left'): number {
  if (!character) return 0;
  const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(element);
  // At its own size the browser may round to whole pixels.
  const font = `${fontStyle} ${fontWeight} ${MEASURED_AT}px ${fontFamily}`;
  const key = side + character + font;
  let bearing = known.get(key);
  if (bearing === undefined) {
    context ??= document.createElement('canvas').getContext('2d');
    if (!context) return 0;
    context.font = font;
    const { width, actualBoundingBoxLeft, actualBoundingBoxRight } = context.measureText(character);
    bearing = (side === 'left' ? -actualBoundingBoxLeft : width - actualBoundingBoxRight) || 0;
    known.set(key, bearing);
  }
  return (bearing * parseFloat(fontSize)) / MEASURED_AT;
}

/** The empty space before the ink of a line of text: at its right side in a right-to-left page. */
export function leadingBearing(text: string, element: Element): number {
  const characters = [...text.trim()];
  if (getComputedStyle(element).direction !== 'rtl') return sideBearing(characters[0], element);
  // A left-to-right text ends at that side.
  const rtl = /[\p{Script=Hebrew}\p{Script=Arabic}]/u.test(characters[0] ?? '');
  return sideBearing(rtl ? characters[0] : characters.at(-1), element, 'right');
}
