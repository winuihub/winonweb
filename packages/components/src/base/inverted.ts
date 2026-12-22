/** The converter of a property that is true by default, whose attribute turns it off. */
export const inverted = {
  fromAttribute: (value: string | null) => value === null,
  toAttribute: (value: boolean) => (value ? null : ''),
};
