/**
 * Fills a module manifest's data fields (id, name, description, version, category, base, enabledByDefault,
 * requires, licenseFeature) from its modules/<id>/module.json, the single copy. The manifest keeps only code.
 */
import type { ModuleCategory, ModuleType } from './types';

const CATEGORIES: readonly string[] = ['interface', 'operation'];

/** The data fields a module.json declares (module.schema.json); the rest is code and stays in the manifest.
 *  category is plain text here because a JSON import types it as string; fromModuleJson checks it. */
export interface ModuleJsonMeta {
  id: string;
  /** theme | panel | platform (platform: has a server part). */
  type?: string;
  name: string;
  description: string;
  version: string;
  category: string;
  base?: boolean;
  enabledByDefault?: boolean;
  requires?: string[];
  licenseFeature?: string;
}

export type ModuleManifestData = Pick<ModuleJsonMeta, 'id' | 'name' | 'description' | 'version'>
  & { category: ModuleCategory; type?: ModuleType }
  & Partial<Pick<ModuleJsonMeta, 'base' | 'enabledByDefault' | 'requires' | 'licenseFeature'>>;

/** Copies the manifest data from a module.json, defaulting the optional fields. */
export function fromModuleJson(meta: ModuleJsonMeta): ModuleManifestData {
  if (!CATEGORIES.includes(meta.category)) throw new Error(`module.json of "${meta.id}": invalid category ("${meta.category}").`);
  return {
    id: meta.id,
    name: meta.name,
    description: meta.description,
    version: meta.version,
    category: meta.category as ModuleCategory,
    type: meta.type as ModuleType | undefined,
    base: meta.base,
    enabledByDefault: meta.enabledByDefault,
    requires: meta.requires ?? [],
    licenseFeature: meta.licenseFeature,
  };
}
