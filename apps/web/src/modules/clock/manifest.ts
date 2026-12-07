/**
 * The `clock` module: one block, `clock.time`, with two options (format and time zone).
 * Its id, version and category are copied in modules/clock/module.json; a test checks that both agree.
 */
import type { ModuleManifest } from '../../core/types';
import type { OptionSpec } from '../../core/settingsSchema';
import { CLOCK_TIME_ZONES } from './format';
import ClockBlock from './ClockBlock';

const FORMAT_OPTION: OptionSpec = {
  key: 'format',
  type: 'select',
  label: 'clock.blocks.time.settings.format.label',
  help: 'clock.blocks.time.settings.format.help',
  default: '24h',
  choices: [
    { value: '24h', label: 'clock.formats.h24' },
    { value: '12h', label: 'clock.formats.h12' },
  ],
};

const TIMEZONE_OPTION: OptionSpec = {
  key: 'timezone',
  type: 'select',
  label: 'clock.blocks.time.settings.timezone.label',
  help: 'clock.blocks.time.settings.timezone.help',
  default: '',
  choices: CLOCK_TIME_ZONES,
};

export const clock: ModuleManifest = {
  id: 'clock',
  name: 'clock.name',
  description: 'clock.description',
  version: '0.1.0',
  category: 'operation',
  enabledByDefault: true,
  blocks: [],
  screenBlocks: [
    {
      id: 'clock.time',
      title: 'clock.blocks.time.title',
      description: 'clock.blocks.time.description',
      keywords: 'clock.blocks.time.keywords',
      options: [FORMAT_OPTION, TIMEZONE_OPTION],
      Component: ClockBlock,
    },
  ],
};
