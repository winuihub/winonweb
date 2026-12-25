<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import { AutoSuggestBox } from '@winonweb/vue';

const CATS = ['Abyssinian', 'American Shorthair', 'Bengal', 'British Shorthair', 'Burmese', 'Persian', 'Siamese'];
const emit = defineEmits<{ pick: [cat: string] }>();
const text = ref('');
const found = shallowRef<string[]>([]);

const suggest = ({ reason, text: typed }: { reason: string; text: string }) => {
  // Not when the arrow keys put a suggestion in the box.
  if (reason !== 'user-input') return;
  found.value = typed ? CATS.filter((cat) => cat.toLowerCase().includes(typed.toLowerCase())) : [];
};
</script>

<template>
  <AutoSuggestBox
    v-model="text"
    header="Cat breed"
    query-icon="&#xE721;"
    :items-source="found"
    @text-changed="suggest($event.detail)"
    @query-submitted="emit('pick', $event.detail.queryText)"
  />
</template>
