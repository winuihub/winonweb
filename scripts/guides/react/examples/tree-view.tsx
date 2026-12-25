import { useState } from 'react';
import { TreeView, TreeViewItem } from '@winonweb/react';

interface Folder { id: string; name: string; hasChildren: boolean; children?: Folder[] }

/** Loads what is in a folder when it opens. `load` returns the folders in it. */
export function Folders({ first, load }: { first: Folder[]; load: (id: string) => Promise<Folder[]> }) {
  const [folders, setFolders] = useState(first);
  const fill = (all: Folder[], id: string, children: Folder[]): Folder[] =>
    all.map((f) => (f.id === id ? { ...f, children } : { ...f, children: f.children && fill(f.children, id, children) }));
  const show = (folder: Folder) => (
    <TreeViewItem key={folder.id} value={folder.id} hasUnrealizedChildren={folder.hasChildren && !folder.children}>
      {folder.name}
      {folder.children?.map(show)}
    </TreeViewItem>
  );
  return (
    <TreeView
      aria-label="Folders"
      onExpanding={async (e) => {
        const { item } = e.detail;
        if (!item.hasUnrealizedChildren) return;
        const children = await load(item.value!);
        setFolders((all) => fill(all, item.value!, children));
      }}
    >
      {folders.map(show)}
    </TreeView>
  );
}
