import { beforeAll } from 'vitest';
import { userEvent } from 'vitest/browser';

/**
 * Test files take turns in one browser page, and the pointer stays where the last file
 * left it: over the next one's control, as like as not, which is then hovered throughout.
 * Start each file with it in the far corner, away from any fixture.
 */
beforeAll(async () => {
  const corner = document.createElement('div');
  corner.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 4px; height: 4px';
  document.body.append(corner);
  await userEvent.hover(corner);
  corner.remove();
});
