/**
 * Hello block: a piece of text with one option (`text`). The simplest possible block,
 * meant as a template for writing other blocks.
 */
import type { BlockSettings } from '../../core/screenLayout';

export default function TextBlock({ settings }: { settings?: BlockSettings }) {
  const text = settings && typeof settings['text'] === 'string' ? settings['text'] : '';
  return (
    <div className="p-4 text-sm leading-relaxed">
      {text || <span className="text-muted-foreground">Empty text block</span>}
    </div>
  );
}
