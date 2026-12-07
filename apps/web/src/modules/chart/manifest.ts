/**
 * The `chart` module: one block, `chart.basic`, with two options (series and kind).
 * Its id, version and category are copied in modules/chart/module.json; a test checks that both agree.
 */
import type { ModuleManifest } from '../../core/types';
import type { OptionSpec } from '../../core/settingsSchema';
import { SAMPLE_SERIES } from './samples';
import ChartBlock from './ChartBlock';

const SERIES_OPTION: OptionSpec = {
  key: 'series',
  type: 'select',
  label: 'chart.blocks.basic.settings.series.label',
  help: 'chart.blocks.basic.settings.series.help',
  default: 'sales',
  choices: SAMPLE_SERIES.map((s) => ({ value: s, label: `chart.series.${s}` })),
};

const KIND_OPTION: OptionSpec = {
  key: 'kind',
  type: 'select',
  label: 'chart.blocks.basic.settings.kind.label',
  help: 'chart.blocks.basic.settings.kind.help',
  default: 'bar',
  choices: [
    { value: 'bar', label: 'chart.kinds.bar' },
    { value: 'line', label: 'chart.kinds.line' },
    { value: 'pie', label: 'chart.kinds.pie' },
  ],
};

export const chart: ModuleManifest = {
  id: 'chart',
  name: 'chart.name',
  description: 'chart.description',
  version: '0.1.0',
  category: 'operation',
  enabledByDefault: true,
  blocks: [],
  screenBlocks: [
    {
      id: 'chart.basic',
      title: 'chart.blocks.basic.title',
      description: 'chart.blocks.basic.description',
      keywords: 'chart.blocks.basic.keywords',
      minHeight: 'm',
      options: [SERIES_OPTION, KIND_OPTION],
      reads: ['samples'],
      Component: ChartBlock,
    },
  ],
};
