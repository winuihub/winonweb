import './button.js';
import { isFree } from './base/define.js';
import { WinContentDialog } from './content-dialog/win-content-dialog.js';

export { WinContentDialog } from './content-dialog/win-content-dialog.js';
export type { ContentDialogResult, ContentDialogButton } from './content-dialog/win-content-dialog.js';

if (isFree('win-content-dialog', WinContentDialog)) customElements.define('win-content-dialog', WinContentDialog);
