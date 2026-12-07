/**
 * The modules this panel ships with, in catalog order. A module listed here appears in the block picker of
 * the block screens, in the menu (when it has a page) and in Settings › Modules.
 */
import type { ModuleManifest } from '../core/types';
import { hello } from './hello/manifest';
import { clock } from './clock/manifest';
import { chart } from './chart/manifest';
import { image } from './image/manifest';
import { notes } from './notes/manifest';

export const MODULES: ModuleManifest[] = [hello, clock, chart, image, notes];

/** No license system yet: every feature counts as available. */
export const hasFeature = (_feature: string): boolean => true;
