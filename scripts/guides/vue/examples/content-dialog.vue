<script setup lang="ts">
import { ref } from 'vue';
import { Button, ContentDialog } from '@winonweb/vue';

const emit = defineEmits<{ delete: [] }>();
const dialog = ref<InstanceType<typeof ContentDialog>>();
const ask = async () => {
  const answer = await dialog.value!.$el.show(); // 'primary', 'secondary' or 'none'
  if (answer === 'primary') emit('delete');
};
</script>

<template>
  <Button @click="ask">Delete</Button>
  <ContentDialog ref="dialog" heading="Delete this file?" primary-button-text="Delete" close-button-text="Cancel" default-button="close">
    You cannot undo this.
  </ContentDialog>
</template>
