'use client';
import { createElement, forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';

// Before the browser paints. On a server React only warns about it.
const useCommit = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * A React component for a WinOnWeb element. React 18 passes everything to an element as text, and
 * every version listens only to events it knows, so properties and events are set here.
 *
 * @param {string} tag
 * @param {string} name
 * @param {string[]} properties What the element has as properties. Anything else is an attribute.
 * @param {Record<string, string>} events Handler to event: `{ onItemClick: 'itemclick' }`.
 */
export function control(tag, name, properties, events) {
  // These are true or false in React, and React 18 would write `hidden="false"`, which hides.
  const own = new Set([...properties, 'hidden', 'inert']);

  const Control = forwardRef((given, ref) => {
    const element = useRef(null);
    const last = useRef({ values: {}, initial: {}, handlers: {} });
    // An element sets some attributes itself, such as its tabindex. That may be before React takes
    // over a page from the server, and it is no mistake.
    const attributes = { ref: element, suppressHydrationWarning: true };
    const values = {};
    const handlers = {};
    for (const [key, value] of Object.entries(given)) {
      if (own.has(key)) values[key] = value;
      else if (key in events) handlers[key] = value;
      else if (key === 'className') attributes.class = value;
      else attributes[key] = value;
    }

    useImperativeHandle(ref, () => element.current, []);

    useCommit(() => {
      const el = element.current;
      const listeners = Object.entries(events).map(([handler, event]) => {
        const listen = (e) => last.current.handlers[handler]?.(e);
        el.addEventListener(event, listen);
        return () => el.removeEventListener(event, listen);
      });
      return () => listeners.forEach((remove) => remove());
    }, []);

    useCommit(() => {
      const el = element.current;
      const before = last.current;
      for (const key of new Set([...Object.keys(before.values), ...Object.keys(values)])) {
        // Only what changed: what people do with the control meanwhile stays.
        if (Object.is(before.values[key], values[key])) continue;
        if (!(key in before.initial)) before.initial[key] = el[key];
        el[key] = values[key] === undefined ? before.initial[key] : values[key];
      }
      before.values = values;
      before.handlers = handlers;
    });

    return createElement(tag, attributes);
  });
  Control.displayName = name;
  return Control;
}
