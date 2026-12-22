import type { Category, Control } from '../types.js';
import { basicInput } from './basic-input.js';
import { collections } from './collections.js';
import { dateTime } from './date-time.js';
import { navigation } from './navigation.js';
import { dialogs, layout, menus, status } from './surfaces.js';
import { text, toolkit } from './text.js';

/** The gallery's contents, in the order of the pane. */
export const categories: Category[] = [basicInput, collections, dateTime, dialogs, layout, menus, navigation, status, text, toolkit];

export const controls: Control[] = categories.flatMap((c) => c.controls);
