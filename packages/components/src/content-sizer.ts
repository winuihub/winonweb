import { isFree } from './base/define.js';
import { WinContentSizer } from './sizers/win-content-sizer.js';

export { WinContentSizer } from './sizers/win-content-sizer.js';
export type { SizerOrientation } from './sizers/sizer-base.js';

if (isFree('win-content-sizer', WinContentSizer)) customElements.define('win-content-sizer', WinContentSizer);
