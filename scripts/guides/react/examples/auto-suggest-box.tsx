import { useState } from 'react';
import { AutoSuggestBox } from '@winonweb/react';

const CATS = ['Abyssinian', 'American Shorthair', 'Bengal', 'British Shorthair', 'Burmese', 'Persian', 'Siamese'];

export function CatSearch({ onPick }: { onPick: (cat: string) => void }) {
  const [text, setText] = useState('');
  const [found, setFound] = useState<string[]>([]);
  return (
    <AutoSuggestBox
      header="Cat breed"
      queryIcon={'\uE721'}
      value={text}
      itemsSource={found}
      onInput={(e) => setText(e.currentTarget.value)}
      onTextChanged={(e) => {
        // Not when the arrow keys put a suggestion in the box.
        if (e.detail.reason !== 'user-input') return;
        const typed = e.detail.text.toLowerCase();
        setFound(typed ? CATS.filter((cat) => cat.toLowerCase().includes(typed)) : []);
      }}
      onQuerySubmitted={(e) => onPick(e.detail.queryText)}
    />
  );
}
