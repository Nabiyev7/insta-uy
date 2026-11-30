/** Blender'dan eksport qilingan manzara (`packages/shared/data/scenery.json`). Brauzer to'plamiga Vite orqali kiradi. */
import data from '../data/scenery.json' with { type: 'json' };
import type { SceneryItem } from './scenery.ts';

export const SCENERY: readonly SceneryItem[] = data as readonly SceneryItem[];
