import { isFree } from './base/define.js';
import { WinExpander } from './expander/win-expander.js';

export { WinExpander } from './expander/win-expander.js';
export type { ExpandDirection, ExpanderContentAlignment } from './expander/win-expander.js';

if (isFree('win-expander', WinExpander)) customElements.define('win-expander', WinExpander);
