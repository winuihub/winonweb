import { isFree } from './base/define.js';
import { WinPasswordBox } from './password-box/win-password-box.js';

export { WinPasswordBox } from './password-box/win-password-box.js';
export type { PasswordRevealMode } from './password-box/win-password-box.js';

if (isFree('win-password-box', WinPasswordBox)) customElements.define('win-password-box', WinPasswordBox);
