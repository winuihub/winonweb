import type { AllowedComponentProps, ComponentCustomProps, HTMLAttributes, VNodeProps } from 'vue';

/** An event of a control, which is `currentTarget`. */
export type ControlEvent<Event, Element> = Event & { readonly currentTarget: Element };

/** A control's own properties, events and models, and what every HTML element takes. */
export type ControlProps<Element, Property extends keyof Element, Events> = Partial<Pick<Element, Property>> &
  Events &
  Omit<HTMLAttributes, Property | keyof Events>;

/** A control as a Vue component. The element is `$el` of a template ref. */
export type Control<Element, Props, Slot extends string> = new () => {
  $props: Props & AllowedComponentProps & ComponentCustomProps & VNodeProps;
  $slots: { [Name in Slot]?: () => any };
  $el: Element;
};
