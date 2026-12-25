<script setup lang="ts">
import { TreeView, TreeViewItem } from '@winonweb/vue';

defineProps<{ folders: { id: string; name: string; files: { id: string; name: string }[] }[] }>();
const emit = defineEmits<{ open: [id: string] }>();
</script>

<template>
  <!-- For any depth, put an item and its children in a component that uses itself. -->
  <TreeView aria-label="Folders" @item-invoked="emit('open', $event.detail.item.value!)">
    <TreeViewItem v-for="folder in folders" :key="folder.id" :value="folder.id">
      {{ folder.name }}
      <TreeViewItem v-for="file in folder.files" :key="file.id" :value="file.id">{{ file.name }}</TreeViewItem>
    </TreeViewItem>
  </TreeView>
</template>
