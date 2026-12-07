/** «Data left behind»: modules that are not installed but still keep data. Reinstall them, or delete the data. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/shared';
import type { ModuleManifest } from '../types';

interface Props {
  items: { id: string; rows: number; module?: ModuleManifest; canInstall: boolean }[];
  locked: boolean;
  onInstall: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
}

export default function LeftoverData({ items, locked, onInstall, onDelete }: Props) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!items.length) return <p className="text-sm text-muted-foreground">{t('block_ui.modules.no_leftover')}</p>;
  return (
    <ul className="bg-[var(--color-surface)] rounded-2xl border border-[var(--color-border)] overflow-hidden">
      {items.map(({ id, rows, module, canInstall }) => {
        const name = module ? t(module.name) : id;
        return (
          <li key={id} data-leftover={id} className="px-4 py-3 border-b last:border-b-0 border-[var(--color-border)] space-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="font-medium">{name}</span>
              <span className="text-xs text-muted-foreground">{t('block_ui.modules.rows', { count: rows })}</span>
              <div className="ml-auto flex gap-1">
                {canInstall && <Button size="sm" disabled={locked} onClick={() => onInstall(id)}>{t('block_ui.modules.reinstall')}</Button>}
                <Button size="sm" variant="secondary" disabled={locked} onClick={() => setAsking(id)}>{t('block_ui.modules.delete_data')}…</Button>
              </div>
            </div>
            {asking === id && (
              <div role="alertdialog" className="rounded-xl border border-red-400/40 bg-red-400/10 p-3 text-sm space-y-2">
                <p>{t('block_ui.modules.delete_confirm', { count: rows, name })}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="destructive" disabled={busy}
                    onClick={() => { setBusy(true); onDelete(id).finally(() => { setBusy(false); setAsking(null); }); }}>{t('block_ui.modules.delete_data')}</Button>
                  <Button size="sm" variant="secondary" onClick={() => setAsking(null)}>{t('common.cancel')}</Button>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
