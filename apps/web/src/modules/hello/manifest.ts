/**
 * The `hello` module: one block screen block, `hello.text`. A module manifest keeps only code;
 * its id, version and category are copied in `modules/hello/module.json`; a test checks that both agree.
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
