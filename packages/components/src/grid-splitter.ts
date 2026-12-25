import { isFree } from './base/define.js';
import { WinGridSplitter } from './sizers/win-grid-splitter.js';

export { WinGridSplitter } from './sizers/win-grid-splitter.js';
export type { GridSplitterResizeBehavior, GridSplitterResizeDirection } from './sizers/win-grid-splitter.js';

if (isFree('win-grid-splitter', WinGridSplitter)) customElements.define('win-grid-splitter', WinGridSplitter);
