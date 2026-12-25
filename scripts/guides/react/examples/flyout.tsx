import { useId, useState } from 'react';
import { Button, Flyout } from '@winonweb/react';

export function EmptyCart({ onEmpty }: { onEmpty: () => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button id={id}>Empty cart</Button>
      <Flyout anchor={id} open={open} onOpen={() => setOpen(true)} onClose={() => setOpen(false)}>
        <p>All items will be removed.</p>
        <Button
          onClick={() => {
            onEmpty();
            setOpen(false);
          }}
        >
          Yes, empty my cart
        </Button>
      </Flyout>
    </>
  );
}
