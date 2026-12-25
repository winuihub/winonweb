<script setup lang="ts">
import { ref } from 'vue';
import { ListView, ListViewItem } from '@winonweb/vue';

defineProps<{ messages: { id: string; from: string; subject: string }[] }>();
const chosen = ref<string[]>([]);
</script>

<template>
  <ListView
    aria-label="Messages"
    selection-mode="multiple"
    style="max-height: 400px"
    @selection-changed="chosen = $event.currentTarget.selectedItems.map((item) => item.value!)"
  >
    <ListViewItem v-for="m in messages" :key="m.id" :value="m.id" :selected="chosen.includes(m.id)">
      <div style="padding: 8px 0">
        <div class="win-body-strong">{{ m.from }}</div>
        <div class="win-caption win-text-secondary">{{ m.subject }}</div>
      </div>
    </ListViewItem>
  </ListView>
  <p>{{ chosen.length }} selected</p>
</template>
