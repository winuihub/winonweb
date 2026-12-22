// The expander's items are settings cards, and it places them: they come first.
import './settings-card.js';
import { isFree } from './base/define.js';
import { WinSettingsExpander } from './settings-expander/win-settings-expander.js';

export { WinSettingsExpander } from './settings-expander/win-settings-expander.js';

if (isFree('win-settings-expander', WinSettingsExpander)) customElements.define('win-settings-expander', WinSettingsExpander);
