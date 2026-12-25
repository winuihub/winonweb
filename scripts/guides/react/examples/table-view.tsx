import { TableView, TableViewColumn } from '@winonweb/react';

interface Product { id: number; name: string; price: number }

// Outside the component: a new function would draw every cell again.
const price = (product: Product) => `$${product.price.toFixed(2)}`;

export function Products({ products, selected, onSelect }: { products: Product[]; selected: Product | null; onSelect: (product: Product | null) => void }) {
  return (
    <TableView
      aria-label="Products"
      style={{ maxHeight: 480 }}
      itemsSource={products}
      selectedItem={selected}
      onSelectionChanged={(e) => onSelect(e.detail.item as Product | null)}
    >
      <TableViewColumn header="Name" binding="name" width="*" sortDirection="ascending" />
      <TableViewColumn header="Price" binding="price" cellTemplate={price} width="auto" />
      <p slot="empty">No products yet.</p>
    </TableView>
  );
}
