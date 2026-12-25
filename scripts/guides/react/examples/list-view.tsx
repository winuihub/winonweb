import { useState } from 'react';
import { ListView, ListViewItem } from '@winonweb/react';

export function Mail({ messages }: { messages: { id: string; from: string; subject: string }[] }) {
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <>
      <ListView
        aria-label="Messages"
        selectionMode="multiple"
        style={{ maxHeight: 400 }}
        onSelectionChanged={(e) => setChosen(e.currentTarget.selectedItems.map((item) => item.value!))}
      >
        {messages.map((m) => (
          <ListViewItem key={m.id} value={m.id} selected={chosen.includes(m.id)}>
            <div style={{ padding: '8px 0' }}>
              <div className="win-body-strong">{m.from}</div>
              <div className="win-caption win-text-secondary">{m.subject}</div>
            </div>
          </ListViewItem>
        ))}
      </ListView>
      <p>{chosen.length} selected</p>
    </>
  );
}
