import './tooltip.js';
import { isFree } from './base/define.js';
import { WinSettingsCard } from './settings-card/win-settings-card.js';

export { WinSettingsCard } from './settings-card/win-settings-card.js';
export type { SettingsContentAlignment, SettingsHorizontalContentAlignment } from './settings-card/settings-row.js';

if (isFree('win-settings-card', WinSettingsCard)) customElements.define('win-settings-card', WinSettingsCard);
