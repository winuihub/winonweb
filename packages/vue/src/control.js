import { cloneVNode, Comment, defineComponent, Fragment, h, onBeforeUnmount, onMounted, shallowRef, Text, watch } from 'vue';

/** What is in a named slot, with the element's `slot` attribute on it. */
const place = (nodes, slot) =>
  nodes.flatMap((node) => {
    if (node.type === Comment) return [];
    if (node.type === Fragment) return Array.isArray(node.children) ? place(node.children, slot) : [];
    if (node.type === Text) return node.children.trim() ? [h('span', { slot }, node.children)] : [];
    return [cloneVNode(node, { slot })];
  });

/**
 * A Vue component for a WinOnWeb element, with its events in Vue's names, its slots, and `v-model`.
 *
 * @param {string} tag
 * @param {string} name
 * @param {Record<string, unknown>} properties What the element has as properties, with their type
 *   for Vue. Anything else is an attribute.
 * @param {Record<string, string>} events Event of the component to event: `{ itemClick: 'itemclick' }`.
 * @param {Record<string, string[]>} models What `v-model` binds: `{ modelValue: ['value', 'input'] }`.
 */
export function control(tag, name, properties, events, models) {
  // No default: Vue would make false of a boolean that is not given. And in a template `max="10"`
  // is text, which becomes a number below.
  const given = (type) => ({ type: type === Number ? [Number, String] : type, default: undefined });
  const props = Object.fromEntries(Object.entries(properties).map(([key, type]) => [key, given(type)]));
  if (models.modelValue) props.modelValue = given(properties[models.modelValue[0]]);

  return defineComponent({
    name,
    props,
    emits: [...Object.keys(events), ...Object.keys(models).map((key) => `update:${key}`)],
    setup(p, { slots, emit }) {
      const element = shallowRef(null);
      const initial = {};
      let before = {};
      let listeners = [];

      const read = () => {
        const values = Object.fromEntries(Object.keys(properties).map((key) => [key, p[key]]));
        if (models.modelValue && p.modelValue !== undefined) values[models.modelValue[0]] = p.modelValue;
        for (const key of Object.keys(values))
          if (properties[key] === Number && typeof values[key] === 'string') values[key] = Number(values[key]);
        return values;
      };
      const apply = (values) => {
        const el = element.value;
        if (!el) return;
        for (const key of Object.keys(values)) {
          // Only what changed: what people do with the control meanwhile stays.
          if (Object.is(before[key], values[key])) continue;
          if (!(key in initial)) initial[key] = el[key];
          el[key] = values[key] === undefined ? initial[key] : values[key];
        }
        before = values;
      };

      onMounted(() => {
        const el = element.value;
        const listen = (event, handler) => {
          el.addEventListener(event, handler);
          listeners.push(() => el.removeEventListener(event, handler));
        };
        for (const [key, [property, ...after]] of Object.entries(models))
          for (const event of after)
            listen(event, () => {
              // It has this value now: setting it again would be for nothing.
              before = { ...before, [property]: el[property] };
              emit(`update:${key}`, el[property]);
            });
        for (const [key, event] of Object.entries(events)) listen(event, (e) => emit(key, e));
        apply(read());
      });
      watch(read, apply, { flush: 'post' });
      onBeforeUnmount(() => {
        for (const remove of listeners) remove();
        listeners = [];
      });

      return () =>
        h(tag, { ref: element }, [
          ...(slots.default?.() ?? []),
          ...Object.keys(slots).filter((key) => key !== 'default').flatMap((key) => place(slots[key](), key)),
        ]);
    },
  });
}
