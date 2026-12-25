import { useRef } from 'react';
import { Button, ContentDialog, type WinContentDialog } from '@winonweb/react';

export function DeleteFile({ onDelete }: { onDelete: () => void }) {
  const dialog = useRef<WinContentDialog>(null);
  const ask = async () => {
    const answer = await dialog.current!.show(); // 'primary', 'secondary' or 'none'
    if (answer === 'primary') onDelete();
  };
  return (
    <>
      <Button onClick={ask}>Delete</Button>
      <ContentDialog ref={dialog} heading="Delete this file?" primaryButtonText="Delete" closeButtonText="Cancel" defaultButton="close">
        You cannot undo this.
      </ContentDialog>
    </>
  );
}
