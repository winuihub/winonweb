import { useState } from 'react';
import { TabView, TabViewItem } from '@winonweb/react';

interface Note { id: string; title: string }

export function Notes({ first }: { first: Note[] }) {
  const [notes, setNotes] = useState(first);
  const [index, setIndex] = useState(0);
  return (
    <TabView
      label="Notes"
      style={{ height: '100%' }}
      selectedIndex={index}
      onSelectionChanged={(e) => setIndex(e.currentTarget.selectedIndex)}
      onAddTabButtonClick={() => {
        setNotes([...notes, { id: String(Date.now()), title: 'Untitled' }]);
        setIndex(notes.length);
      }}
      onTabCloseRequested={(e) => setNotes(notes.filter((_, i) => i !== e.detail.index))}
      onTabReorder={(e) => {
        e.preventDefault(); // Your list moves, and React moves the tabs.
        const next = [...notes];
        next.splice(e.detail.to, 0, ...next.splice(e.detail.from, 1));
        setNotes(next);
      }}
    >
      {notes.map((note) => (
        <TabViewItem key={note.id} header={note.title} icon={'\uE8A5'}>
          <p style={{ padding: 16 }}>{note.title}</p>
        </TabViewItem>
      ))}
    </TabView>
  );
}
