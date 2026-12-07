/**
 * Block picker (the «+ Añadir bloque» inserter): a search box, an optional «+ Nuevo bloque» button,
 * and the blocks grouped by module with «My blocks» last. Pure presentation: the caller passes the blocks it wants
 * to offer (already filtered by `multiple` and the ones already placed) and handles the click.
 */
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { groupBlocks, searchBlocks } from '../blockCatalog';
import type { ScreenBlock } from './BlockScreen';

interface Props {
  /** Blocks to offer (already filtered by the caller). */
  blocks: ScreenBlock[];
  /** Called with the chosen block. */
  onPick: (block: ScreenBlock) => void;
  /** When given, shows the «+ Nuevo bloque» button. */
  onNew?: () => void;
  /** Some blocks are still loading. */
  loading?: boolean;
}

export default function BlockPicker({ blocks, onPick, onNew, loading = false }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  // Focus the search box as soon as the picker opens (it mounts with the modal).
  useEffect(() => { inputRef.current?.focus(); }, []);

  const found = searchBlocks(blocks, text);
  const groups = groupBlocks(found);

  return (
    <div className="grid gap-2">
      <input ref={inputRef} type="text" value={text} onChange={(e) => setText(e.target.value)}
        placeholder={t('block_ui.screen.search_placeholder')} aria-label={t('block_ui.screen.search_placeholder')}
        className="min-h-[44px] w-full px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-foreground text-sm" />
      {onNew && (
        <button type="button" data-new-block onClick={onNew}
          className="min-h-[44px] justify-self-start px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-sm hover:border-[var(--color-primary)]">
          {t('block_ui.screen.new_block')}
        </button>
      )}
      {loading && <p className="text-sm text-muted-foreground">{t('block_ui.screen.loading')}</p>}
      {!loading && groups.length === 0 && (
        <p className="text-sm text-muted-foreground">{t('block_ui.screen.no_match')}</p>
      )}
      {groups.map((g) => (
        <div key={g.group} className="grid gap-1">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase mt-1">{g.group}</p>
          {g.blocks.map((b) => (
            <button key={b.id} type="button" data-pick-block={b.id} onClick={() => onPick(b)}
              className="min-h-[52px] text-left px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] hover:border-[var(--color-primary)]">
              <span className="flex flex-wrap items-center gap-1">
                <span className="text-sm font-medium">{b.label}</span>
                {b.format === 'html' && (
                  <span className="text-[11px] text-muted-foreground border border-[var(--color-border)] rounded-full px-2 py-0.5">
                    {t('block_ui.screen.format_html')}
                  </span>
                )}
              </span>
              {b.description && <span className="block text-xs text-muted-foreground">{b.description}</span>}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
