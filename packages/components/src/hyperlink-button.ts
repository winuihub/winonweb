import { isFree } from './base/define.js';
import { WinHyperlinkButton } from './hyperlink-button/win-hyperlink-button.js';

export { WinHyperlinkButton } from './hyperlink-button/win-hyperlink-button.js';

if (isFree('win-hyperlink-button', WinHyperlinkButton)) customElements.define('win-hyperlink-button', WinHyperlinkButton);
