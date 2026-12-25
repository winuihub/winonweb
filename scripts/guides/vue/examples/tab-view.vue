<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { TabView, TabViewItem } from '@winonweb/vue';

const props = defineProps<{ first: { id: string; title: string }[] }>();
const notes = ref([...props.first]);
const index = ref(0);

const add = async () => {
  notes.value.push({ id: String(Date.now()), title: 'Untitled' });
  await nextTick(); // The tab has to be there before it can be selected.
  index.value = notes.value.length - 1;
};
const move = ({ from, to }: { from: number; to: number }) => {
  notes.value.splice(to, 0, ...notes.value.splice(from, 1));
};
</script>

<template>
  <!-- `tab-reorder` is prevented: your list moves, and Vue moves the tabs. -->
  <TabView
    v-model="index"
    label="Notes"
    style="height: 100%"
    @add-tab-button-click="add"
    @tab-close-requested="notes.splice($event.detail.index, 1)"
    @tab-reorder.prevent="move($event.detail)"
  >
    <TabViewItem v-for="note in notes" :key="note.id" :header="note.title" icon="&#xE8A5;">
      <p style="padding: 16px">{{ note.title }}</p>
    </TabViewItem>
  </TabView>
</template>
