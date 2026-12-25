import { isFree } from './base/define.js';
import { WinPropertySizer } from './sizers/win-property-sizer.js';

export { WinPropertySizer } from './sizers/win-property-sizer.js';
export type { SizerOrientation } from './sizers/sizer-base.js';

if (isFree('win-property-sizer', WinPropertySizer)) customElements.define('win-property-sizer', WinPropertySizer);
