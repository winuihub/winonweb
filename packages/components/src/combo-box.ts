import { isFree } from './base/define.js';
import { WinComboBoxItem } from './combo-box/win-combo-box-item.js';
import { WinComboBox } from './combo-box/win-combo-box.js';

export { WinComboBox } from './combo-box/win-combo-box.js';
export type { ComboBoxTextSubmittedDetail } from './combo-box/win-combo-box.js';
export { WinComboBoxItem } from './combo-box/win-combo-box-item.js';

// Items first: a combo box that upgrades finds its children already upgraded.
if (isFree('win-combo-box-item', WinComboBoxItem)) customElements.define('win-combo-box-item', WinComboBoxItem);
if (isFree('win-combo-box', WinComboBox)) customElements.define('win-combo-box', WinComboBox);
