<script setup lang="ts">
import { TableView, TableViewColumn } from '@winonweb/vue';

interface Product { id: number; name: string; price: number }

// The array comes from a `shallowRef`: with `ref` the selected item is not the one in your array.
defineProps<{ products: Product[] }>();
const selected = defineModel<Product | null>('selected', { default: null });
const price = (product: Product) => `$${product.price.toFixed(2)}`;
</script>

<template>
  <TableView v-model="selected" aria-label="Products" style="max-height: 480px" :items-source="products">
    <TableViewColumn header="Name" binding="name" width="*" sort-direction="ascending" />
    <TableViewColumn header="Price" binding="price" :cell-template="price" width="auto" />
    <template #empty><p>No products yet.</p></template>
  </TableView>
</template>
