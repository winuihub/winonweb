import type { ForwardRefExoticComponent, HTMLAttributes, RefAttributes } from 'react';

/** An event of a control, which is `currentTarget`. */
export type ControlEvent<Event, Element> = Event & { readonly currentTarget: Element };

/** A control's own properties and events, and what every HTML element takes. */
export type ControlProps<Element, Property extends keyof Element, Events> = Partial<Pick<Element, Property>> &
  Events &
  Omit<HTMLAttributes<Element>, Property | keyof Events>;

/** A control as a React component. Its `ref` is the element. */
export type Control<Element, Props> = ForwardRefExoticComponent<Props & RefAttributes<Element>>;
