/**
 * The `image` module: one block, `image.background`, that can be the background of a block screen.
 * Its options are the picture address and how it fits. Its id, version and category are copied in
 * modules/image/module.json; a test checks that both agree.
 */
import type { ModuleManifest } from '../../core/types';
import type { OptionSpec } from '../../core/settingsSchema';
import { SAMPLE_BACKGROUND } from './url';
import ImageBlock from './ImageBlock';

const URL_OPTION: OptionSpec = {
  key: 'url',
  type: 'text',
  label: 'image.blocks.background.settings.url.label',
  help: 'image.blocks.background.settings.url.help',
  default: SAMPLE_BACKGROUND,
};

const FIT_OPTION: OptionSpec = {
  key: 'fit',
  type: 'select',
  label: 'image.blocks.background.settings.fit.label',
  help: 'image.blocks.background.settings.fit.help',
  default: 'cover',
  choices: [
    { value: 'cover', label: 'image.fit.cover' },
    { value: 'contain', label: 'image.fit.contain' },
  ],
};

export const image: ModuleManifest = {
  id: 'image',
  name: 'image.name',
  description: 'image.description',
  version: '0.1.0',
  category: 'operation',
  enabledByDefault: true,
  blocks: [],
  screenBlocks: [
    {
      id: 'image.background',
      title: 'image.blocks.background.title',
      description: 'image.blocks.background.description',
      keywords: 'image.blocks.background.keywords',
      minHeight: 'm',
      options: [URL_OPTION, FIT_OPTION],
      Component: ImageBlock,
    },
  ],
};
