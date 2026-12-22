import { isFree } from './base/define.js';
import { WinSlider } from './slider/win-slider.js';

export { WinSlider } from './slider/win-slider.js';
export type { SliderOrientation, SliderTickPlacement } from './slider/win-slider.js';

if (isFree('win-slider', WinSlider)) customElements.define('win-slider', WinSlider);
