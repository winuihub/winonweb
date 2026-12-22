import { svg } from 'lit';

/**
 * The pane's three animated icons, from microsoft-ui-xaml's AnimatedVisuals: the shapes of
 * AnimatedBackVisualSource, AnimatedGlobalNavigationButtonVisualSource and
 * AnimatedSettingsVisualSource in DIP about the icon's centre (the compositions are 48
 * wide and shown at 16), and their NormalToPressed and PressedToNormal segments. Hover has
 * no motion in any of them.
 */

const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const EASE_PRESS = 'cubic-bezier(0.167, 0.167, 0, 1)';
const EASE_SETTLE = 'cubic-bezier(0.35, 0, 0, 1)';

/** An arrow: the head's outline, and a shaft that shortens towards its round end. */
export const backIcon = svg`<g transform="scale(0.75)" fill="currentColor">
  <path
    class="head"
    d="M-0.837 6.868C-0.633 7.054 -0.317 7.04 -0.131 6.836C0.055 6.632 0.041 6.315 -0.163 6.129L-6.331 0.499L-5.328 0.489L-5.328 -0.511L-6.328 -0.501L-0.163 -6.129C0.041 -6.315 0.055 -6.632 -0.131 -6.836C-0.317 -7.04 -0.633 -7.054 -0.837 -6.868L-7.753 -0.554C-7.893 -0.426 -7.973 -0.258 -7.993 -0.085C-7.998 -0.058 -8 -0.03 -8 -0.001C-8 0.026 -7.998 0.052 -7.994 0.078C-7.976 0.254 -7.895 0.424 -7.753 0.554L-0.837 6.868Z"
  ></path>
  <path
    class="shaft"
    d="M-5.33 -0.5L7.5 -0.5C7.776 -0.5 8 -0.276 8 0C8 0.276 7.776 0.5 7.5 0.5L-5.33 0.5Z"
  ></path>
</g>`;

/** Three bars with round ends. They sit off the pixel grid, as in WinUI 2.3. */
export const menuIcon = svg`<path
  class="bars"
  fill="none"
  stroke="currentColor"
  stroke-width="0.917"
  stroke-linecap="round"
  d="M-7 -4.583H7M-7 0.138H7M-7 4.583H7"
></path>`;

export const settingsIcon = svg`<path
  class="gear"
  fill="currentColor"
  fill-rule="evenodd"
  d="M-6.979 -2.258C-6.66 -3.243 -6.136 -4.147 -5.443 -4.914C-5.326 -5.044 -5.142 -5.09 -4.978 -5.031L-3.323 -4.44C-2.874 -4.28 -2.38 -4.513 -2.22 -4.962C-2.204 -5.006 -2.192 -5.051 -2.184 -5.097L-1.869 -6.828C-1.838 -7 -1.705 -7.137 -1.534 -7.173C-1.033 -7.28 -0.52 -7.333 0 -7.333C0.52 -7.333 1.033 -7.279 1.533 -7.173C1.704 -7.137 1.836 -7 1.867 -6.828L2.183 -5.097C2.269 -4.628 2.718 -4.318 3.187 -4.403C3.233 -4.411 3.278 -4.424 3.322 -4.44L4.977 -5.031C5.141 -5.09 5.326 -5.044 5.443 -4.914C6.136 -4.147 6.66 -3.243 6.979 -2.258C7.033 -2.092 6.98 -1.909 6.847 -1.796L5.506 -0.658C5.143 -0.35 5.099 0.196 5.407 0.559C5.437 0.595 5.47 0.628 5.506 0.658L6.847 1.797C6.98 1.91 7.033 2.092 6.979 2.258C6.66 3.243 6.136 4.148 5.443 4.915C5.326 5.045 5.141 5.091 4.977 5.032L3.322 4.44C2.873 4.28 2.38 4.513 2.22 4.962C2.204 5.006 2.191 5.052 2.183 5.098L1.867 6.829C1.836 7.001 1.704 7.137 1.533 7.173C1.033 7.279 0.52 7.334 0 7.334C-0.52 7.334 -1.033 7.28 -1.534 7.173C-1.705 7.137 -1.838 7 -1.869 6.828L-2.184 5.098C-2.269 4.629 -2.718 4.318 -3.187 4.404C-3.233 4.412 -3.279 4.424 -3.323 4.44L-4.978 5.032C-5.142 5.091 -5.326 5.045 -5.443 4.915C-6.136 4.148 -6.66 3.243 -6.979 2.258C-7.033 2.092 -6.981 1.91 -6.848 1.797L-5.507 0.658C-5.144 0.35 -5.099 -0.195 -5.407 -0.558C-5.437 -0.594 -5.471 -0.628 -5.507 -0.658L-6.848 -1.796C-6.981 -1.909 -7.033 -2.092 -6.979 -2.258ZM-6.064 -2.263L-4.948 -1.315C-4.877 -1.254 -4.811 -1.188 -4.75 -1.117C-4.133 -0.391 -4.222 0.698 -4.948 1.315L-6.064 2.263C-5.812 2.938 -5.449 3.565 -4.99 4.12L-3.613 3.628C-3.525 3.596 -3.434 3.572 -3.342 3.555C-2.404 3.384 -1.506 4.005 -1.335 4.943L-1.073 6.382C-0.721 6.441 -0.362 6.471 0 6.471C0.362 6.471 0.72 6.441 1.072 6.382L1.335 4.943C1.352 4.851 1.375 4.76 1.407 4.672C1.728 3.775 2.715 3.307 3.613 3.628L4.99 4.12C5.448 3.565 5.812 2.938 6.064 2.263L4.948 1.315C4.877 1.254 4.81 1.188 4.749 1.117C4.132 0.391 4.222 -0.698 4.948 -1.315L6.064 -2.263C5.812 -2.938 5.448 -3.565 4.99 -4.12L3.613 -3.627C3.525 -3.595 3.434 -3.572 3.342 -3.555C2.405 -3.384 1.506 -4.005 1.335 -4.942L1.072 -6.382C0.72 -6.441 0.362 -6.471 0 -6.471C-0.362 -6.471 -0.721 -6.441 -1.073 -6.382L-1.335 -4.943C-1.352 -4.851 -1.376 -4.759 -1.408 -4.671C-1.729 -3.774 -2.716 -3.306 -3.613 -3.627L-4.99 -4.12C-5.449 -3.565 -5.812 -2.938 -6.064 -2.263ZM-2.157 0C-2.157 -1.191 -1.191 -2.157 0 -2.157C1.191 -2.157 2.157 -1.191 2.157 0C2.157 1.191 1.191 2.157 0 2.157C-1.191 2.157 -2.157 1.191 -2.157 0ZM-1.294 0C-1.294 0.715 -0.715 1.294 0 1.294C0.715 1.294 1.294 0.715 1.294 0C1.294 -0.715 0.715 -1.294 0 -1.294C-0.715 -1.294 -1.294 -0.715 -1.294 0Z"
></path>`;

export type PaneIcon = 'back' | 'menu' | 'settings';

interface Motion {
  /** The class of the path that moves. */
  part: string;
  press: Keyframe[];
  pressDuration: number;
  release: Keyframe[];
  releaseDuration: number;
}

/**
 * Offsets are in the icon's user units: the arrow's group is scaled by 0.75, so the head's
 * 3 DIP are 4 of its units. The shaft scales about its round end.
 */
const MOTION: Record<PaneIcon, Motion[]> = {
  back: [
    {
      part: 'head',
      press: [{ transform: 'translateX(0)', easing: EASE_PRESS }, { transform: 'translateX(4px)' }],
      pressDuration: 150,
      release: [
        { offset: 0, transform: 'translateX(4px)', easing: 'cubic-bezier(0.85, 0, 0.75, 1)' },
        { offset: 0.526, transform: 'translateX(-1.785px)', easing: EASE_SETTLE },
        { offset: 1, transform: 'translateX(0)' },
      ],
      releaseDuration: 317,
    },
    {
      part: 'shaft',
      press: [
        { transform: 'translateX(0) scaleX(1)', easing: EASE_PRESS },
        { transform: 'translateX(0.417px) scaleX(0.721)' },
      ],
      pressDuration: 150,
      release: [
        { offset: 0, transform: 'translateX(0.417px) scaleX(0.721)', easing: 'cubic-bezier(0.55, 0, 0.75, 1)' },
        { offset: 0.526, transform: 'translateX(-1.667px) scaleX(1.009)', easing: EASE_SETTLE },
        { offset: 1, transform: 'translateX(0) scaleX(1)' },
      ],
      releaseDuration: 317,
    },
  ],
  // The round ends move 3.33 DIP in on each side, then 0.33 past rest.
  menu: [
    {
      part: 'bars',
      press: [{ transform: 'scaleX(1)', easing: EASE_PRESS }, { transform: 'scaleX(0.553)' }],
      pressDuration: 150,
      release: [
        { offset: 0, transform: 'scaleX(0.553)', easing: 'cubic-bezier(0.85, 0, 0.75, 1)' },
        { offset: 0.421, transform: 'scaleX(1.044)', easing: EASE_SETTLE },
        { offset: 1, transform: 'scaleX(1)' },
      ],
      releaseDuration: 317,
    },
  ],
  settings: [
    {
      part: 'gear',
      press: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-20deg)' }],
      pressDuration: 150,
      release: [{ transform: 'rotate(-20deg)', easing: 'cubic-bezier(0, 0, 0, 1)' }, { transform: 'rotate(360deg)' }],
      releaseDuration: 650,
    },
  ],
};

/** The held press of each moving part. */
const held = new WeakMap<Element, Animation>();

/**
 * Play an icon's press (held until the release) or its release. `root` holds the icon's SVG.
 */
export function animatePaneIcon(root: ParentNode | null | undefined, icon: PaneIcon, press: boolean): void {
  if (!root) return;
  for (const motion of MOTION[icon]) {
    const part = root.querySelector(`.${motion.part}`);
    if (!part || typeof part.animate !== 'function') continue;
    const before = held.get(part);
    if (!press && !before) continue;
    before?.cancel();
    held.delete(part);
    if (reducedMotion()) continue;
    if (press) held.set(part, part.animate(motion.press, { duration: motion.pressDuration, fill: 'forwards' }));
    else part.animate(motion.release, { duration: motion.releaseDuration });
  }
}
