# @winonweb/react

WinOnWeb's controls as React components, with the names that XAML uses. They look and behave as
WinUI 3's do. For React 18 and later, in JavaScript or TypeScript.

Every control, with live examples, code and API: [the gallery](https://winuihub.com/winonweb/).

Not affiliated with Microsoft.

```sh
npm install @winonweb/react @winonweb/tokens
```

```jsx
import { useState } from 'react';
import '@winonweb/tokens/index.css'; // once, in the app
import { Button, TextBox } from '@winonweb/react';

export function Form() {
  const [name, setName] = useState('');
  return (
    <>
      <TextBox header="Name" value={name} onInput={(e) => setName(e.currentTarget.value)} />
      <Button appearance="accent" disabled={!name} onClick={() => save(name)}>Save</Button>
    </>
  );
}
```

A build includes only the controls that you import.

- **Properties** have the names of the element's: `selectedIndex`, `paneDisplayMode`. `className`,
  `style`, `id`, `aria-*` and React's own events work as on any element.
- **Events** are `on` and the event's name: `onSelectionChanged`, `onItemClick`, `onClosed`. They get the
  DOM event. Its `currentTarget` is the control, and `detail` has what the event says.
- **`ref`** is the element itself, with its methods: `await ref.current.show()`.
- **Slots** are children with a `slot`: `<Button><MyIcon slot="icon" />Save</Button>`. The component
  has to pass `slot` on to its element.
- **State.** A control changes by itself when it is used, and a property is set when its value
  changes. So keep the two together with `onInput`, `onChange` or `onClosed`. A value that your
  handler refuses stays in the control until you set another.
- **Servers.** A page can be rendered on a server. A control takes its looks and its properties in the
  browser.
- **Next.js** needs no setup. Import the tokens in `app/layout.tsx`. The files are marked with
  `'use client'`, so that a server component can use a control too. One with a handler such as
  `onClick` has to be in a component of yours with `'use client'`.

The names are those of the elements without `win-`, as XAML writes them: `CheckBox`, `ToolTip`, and
`RadioButtons` for `win-radio-group`.

The components are made from the elements' own description by `scripts/build.mjs`. There is nothing to
write for a new control.
