<script setup lang="ts">
import { ref } from 'vue';
import { Button, TeachingTip } from '@winonweb/vue';

const open = ref(false);
</script>

<template>
  <Button id="save-tip" @click="open = true">Show tip</Button>
  <TeachingTip v-model:open="open" anchor="save-tip" heading="Saving is automatic" subtitle="Your changes are kept as you make them." />
</template>
