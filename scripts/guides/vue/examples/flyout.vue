<script setup lang="ts">
import { ref } from 'vue';
import { Button, Flyout } from '@winonweb/vue';

const emit = defineEmits<{ empty: [] }>();
const open = ref(false);
const empty = () => {
  emit('empty');
  open.value = false;
};
</script>

<template>
  <Button id="empty-cart">Empty cart</Button>
  <Flyout v-model:open="open" anchor="empty-cart">
    <p>All items will be removed.</p>
    <Button @click="empty">Yes, empty my cart</Button>
  </Flyout>
</template>
