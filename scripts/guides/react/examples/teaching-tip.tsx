import { useId, useState } from 'react';
import { Button, TeachingTip } from '@winonweb/react';

export function SaveTip() {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button id={id} onClick={() => setOpen(true)}>Show tip</Button>
      <TeachingTip
        anchor={id}
        open={open}
        onClosed={() => setOpen(false)}
        heading="Saving is automatic"
        subtitle="Your changes are kept as you make them."
      />
    </>
  );
}
