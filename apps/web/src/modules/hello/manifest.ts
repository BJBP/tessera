/**
 * The `hello` module: one block screen block, `hello.text`. A module manifest keeps only code;
 * its data (id, name, description…) comes from `modules/hello/module.json`.
 */
import type { ModuleManifest } from '../../core/types';
import { type OptionSpec } from '../../core/settingsSchema';
import TextBlock from './TextBlock';

const TEXT_OPTION: OptionSpec = {
  key: 'text',
  type: 'text',
  label: 'hello.blocks.text.settings.text.label',
  help: 'hello.blocks.text.settings.text.help',
};

export const hello: ModuleManifest = {
  id: 'hello',
  name: 'hello.name',
  description: 'hello.description',
  version: '0.1.0',
  category: 'operation',
  enabledByDefault: true,
  blocks: [],
  /** Blocks for block screens (Home, …). */
  screenBlocks: [
    {
      id: 'hello.text',
      title: 'hello.blocks.text.title',
      description: 'hello.blocks.text.description',
      options: [TEXT_OPTION],
      Component: TextBlock,
    },
  ],
};
