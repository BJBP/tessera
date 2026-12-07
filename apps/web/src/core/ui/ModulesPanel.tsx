/**
 * Settings › Modules, as a store: «Installed», «Available» and «Data left behind», with a search.
 * Each module has ⚙ (options), ⓘ (version, requirements, blocks) and Install / Uninstall, which warns about what it
 * drags along and can also delete what the module saved. Installing creates no table: it only turns the module on.
 */
import { useEffect, useState, useSyncExternalStore, type ComponentType as ReactComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Button, Modal } from '../../components/shared';
import { clearPageInMenu, getMenuChoicesRaw, menuState, parseMenuChoices, setPageInMenu, subscribeMenuChoices } from '../menuVisibility';
import { dependentsOf, isUsable, type ModuleStatus } from '../moduleRegistry';
import { moduleKind, MODULE_KINDS, type ModuleKind } from '../moduleKind';
import type { ModuleDataPort } from '../ports';
import { settingsTabKey, settingsTabTitle } from '../settingsTabs';
import type { ModuleManifest, SettingsViewer } from '../types';
import LeftoverData from './LeftoverData';
import { useDevice, useModuleStatuses, useUi } from './context';
import OptionsDialog from './OptionsDialog';

type Tab = 'installed' | 'available' | 'leftover';
const STATUS_DOT: Record<ModuleStatus, string> = { base: '●', active: '●', inactive: '○', locked: '🔒' };

/** Platform modules (sensors, meters…) live on the server: the admin turns them on and off here. */
const isPlatform = (m: ModuleManifest) => m.type === 'platform';

const SEG = 'inline-flex flex-wrap overflow-hidden rounded-lg border border-[var(--color-border)]';
const segBtn = (active: boolean) => `min-h-[44px] px-3 text-sm ${active ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]' : 'text-muted-foreground'}`;

/**
 * The three menu levels for one page (Default › Organization › For you) and the result, as in the mock-up.
 * Only an admin, with the panel synced, changes the «Organization» level; everyone changes «For you».
 */
function MenuLevels({ path, to, title, hiddenInMenu, orgValue, myValue, canOrg, onOrg, onMine, onClear }: {
  path: string; to: string; /** Already translated (or a created screen's own name). */ title: string; hiddenInMenu: boolean | undefined;
  orgValue: boolean | undefined; myValue: boolean | undefined; canOrg: boolean;
  onOrg: (value: boolean | null) => void; onMine: (value: boolean) => void; onClear: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const state = menuState({ path, hiddenInMenu },
    orgValue === undefined ? {} : { [path]: orgValue }, myValue === undefined ? {} : { [path]: myValue });
  const byLabel = state.by === 'you' ? t('block_ui.modules.menu_by_you')
    : state.by === 'org' ? t('block_ui.modules.menu_org') : t('block_ui.modules.menu_default');
  const valueText = (v: boolean | undefined) => v === undefined
    ? t('block_ui.modules.menu_value_default') : v ? t('block_ui.modules.menu_value_visible') : t('block_ui.modules.menu_value_hidden');
  return (
    <div className="mt-2 rounded-xl border border-[var(--color-border)] bg-[var(--surface-2)] p-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{title}</span>
        <Button size="sm" variant="ghost" aria-label={t('block_ui.modules.open_named', { name: title })} onClick={() => navigate(to)}>{t('block_ui.modules.open')}</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-28 text-sm text-muted-foreground">{t('block_ui.modules.menu_default')}</span>
        <b className="text-sm">{hiddenInMenu ? t('block_ui.modules.menu_value_hidden') : t('block_ui.modules.menu_value_visible')}</b>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-28 text-sm text-muted-foreground">{t('block_ui.modules.menu_org')}</span>
        {canOrg ? (
          <span role="group" aria-label={t('block_ui.modules.menu_org')} className={SEG}>
            <button type="button" className={segBtn(orgValue === undefined)} aria-pressed={orgValue === undefined} onClick={() => onOrg(null)}>{t('block_ui.modules.menu_value_default')}</button>
            <button type="button" className={segBtn(orgValue === true)} aria-pressed={orgValue === true} onClick={() => onOrg(true)}>{t('block_ui.modules.menu_value_visible')}</button>
            <button type="button" className={segBtn(orgValue === false)} aria-pressed={orgValue === false} onClick={() => onOrg(false)}>{t('block_ui.modules.menu_value_hidden')}</button>
          </span>
        ) : <span className="text-sm">{valueText(orgValue)}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-28 text-sm text-muted-foreground">{t('block_ui.modules.menu_you')}</span>
        <span role="group" aria-label={t('block_ui.modules.menu_you')} className={SEG}>
          <button type="button" className={segBtn(myValue === undefined)} aria-pressed={myValue === undefined} onClick={onClear}>{t('block_ui.modules.menu_value_follow')}</button>
          <button type="button" className={segBtn(myValue === true)} aria-pressed={myValue === true} onClick={() => onMine(true)}>{t('block_ui.modules.menu_value_visible')}</button>
          <button type="button" className={segBtn(myValue === false)} aria-pressed={myValue === false} onClick={() => onMine(false)}>{t('block_ui.modules.menu_value_hidden')}</button>
        </span>
      </div>
      <p className="text-sm">{state.shown
        ? t('block_ui.modules.menu_result_shown', { by: byLabel })
        : t('block_ui.modules.menu_result_hidden', { by: byLabel })}</p>
    </div>
  );
}

/**
 * hasFeature: license features the app knows (true while there is no license system, so nothing locks by mistake).
 * canEditLayout: the block interface is the active theme, so «Edit frame» has something to edit.
 * data: where module data is counted and deleted; without it the «Data left behind» tab and the delete option hide.
 * viewer: who is looking; with it, the module's Settings tabs they may see get their menu levels too.
 */
export default function ModulesPanel({ hasFeature, canEditLayout = true, data, viewer }: { hasFeature: (f: string) => boolean; canEditLayout?: boolean; data?: ModuleDataPort; viewer?: SettingsViewer }) {
  const { t } = useTranslation();
  // Each page's own menu choice (this browser); «Open» reaches the page either way.
  const menuChoices = parseMenuChoices(useSyncExternalStore(subscribeMenuChoices, getMenuChoicesRaw));
  const modules = useUi((s) => s.modules);
  // A module's screens with their three menu levels: its menu pages, its factory screens (not removed), the created
  // screens (under the Creator module), then its Settings tabs this viewer may see.
  const pagesState = useUi((s) => s.pagesState);
  const removed = new Set(pagesState.removed);
  const screensOf = (m: ModuleManifest) => [
    ...(m.pages ?? []).map((p) => ({ path: p.path, to: p.path, title: p.label ?? t(p.title), hiddenInMenu: p.hiddenInMenu, inSettings: false })),
    ...(m.screens ?? []).filter((s) => !removed.has(s.id)).map((s) => ({ path: s.path, to: s.path, title: t(s.title), hiddenInMenu: s.hiddenInMenu, inSettings: false })),
    ...(m.id === 'html-modules' ? pagesState.created.map((c) => ({ path: `/p/${c.id}`, to: `/p/${c.id}`, title: c.title, hiddenInMenu: false, inSettings: false })) : []),
    ...(viewer ? (m.settingsTabs ?? []).filter((tab) => !tab.visible || tab.visible(viewer)) : []).map((tab) => ({
      path: settingsTabKey(tab.id), to: `/settings?tab=${tab.id}`, title: t(settingsTabTitle(tab, viewer!)), hiddenInMenu: false, inSettings: true })),
  ];
  const moduleState = useUi((s) => s.moduleState);
  const options = useUi((s) => s.options);
  const setModuleEnabled = useUi((s) => s.setModuleEnabled);
  const saveModuleOptions = useUi((s) => s.saveModuleOptions);
  const requestEdit = useUi((s) => s.requestEdit);
  const device = useDevice();
  const statuses = useModuleStatuses(hasFeature);
  const shared = useUi((s) => s.shared);
  const orgMenu = useUi((s) => s.orgMenu);
  const setOrgMenuChoice = useUi((s) => s.setOrgMenuChoice);
  const saveError = useUi((s) => s.saveError);
  const setSaveError = useUi((s) => s.setSaveError);
  // Non-admins see the organization's choice but cannot change it.
  const locked = !shared.canEdit;
  const [configuring, setConfiguring] = useState<ModuleManifest | null>(() => {
    // ?module=<id> (from a screen's ⚙ «More options») opens that module's options straight away.
    const id = new URLSearchParams(window.location.search).get('module');
    return modules.find((m) => m.id === id) ?? null;
  });
  // Consume ?module= so leaving the tab and coming back does not reopen the dialog (the panel remounts on tab
  // switch). Replace the entry, not push, so the back button does not bounce between the two states.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('module')) return;
    params.delete('module');
    const qs = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }, []);
  const [info, setInfo] = useState<string | null>(null);
  const [confirmOff, setConfirmOff] = useState<{ id: string; also: string[]; platform: boolean; rows: number } | null>(null);
  const [wipe, setWipe] = useState(false);
  const [tab, setTab] = useState<Tab>('installed');
  const [query, setQuery] = useState('');
  const [sizes, setSizes] = useState<Record<string, number>>({});
  const [dataError, setDataError] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const withData = !!data && !locked;
  const loadSizes = () => { data?.sizes().then(setSizes).catch(() => setDataError(true)); };
  useEffect(() => { if (withData) loadSizes(); }, [withData]); // eslint-disable-line react-hooks/exhaustive-deps
  const removeData = (id: string) => (data ? data.remove(id).then(loadSizes).catch(() => setDataError(true)) : Promise.resolve());
  const nameOf = (id: string) => t(modules.find((m) => m.id === id)?.name ?? id);
  // A module with its own Config screen shows ⚙ (only for admins); otherwise the schema-driven ⚙ as before.
  const Config = configuring ? configuring.Config as unknown as ReactComponentType : undefined;

  const installed = (id: string) => ['base', 'active'].includes(statuses[id]);
  const needle = query.trim().toLowerCase();
  const matches = (name: string, desc = '') => !needle || (name + ' ' + desc).toLowerCase().includes(needle);
  // Translated titles of a module's blocks and block screens, shown under its name and searched too.
  const blockTitles = (m: ModuleManifest) => (m.screenBlocks ?? []).map((b) => t(b.title));
  const screenTitles = (m: ModuleManifest) => (m.screens ?? []).map((s) => t(s.title));
  // Translated titles of a module's ready-made parts (its `blocks` then its `pages`), shown for «both» modules.
  const fixedTitles = (m: ModuleManifest) => [...(m.blocks ?? []).map((b) => t(b.title)), ...(m.pages ?? []).map((p) => t(p.title))];
  // The search also finds a module by the translated name of its blocks, block screens and ready-made parts.
  const matchesModule = (m: ModuleManifest) => !needle
    || [t(m.name), t(m.description), ...blockTitles(m), ...screenTitles(m), ...fixedTitles(m)].join(' ').toLowerCase().includes(needle);
  const shownIn = (kind: ModuleKind) => modules.filter((m) => moduleKind(m) === kind
    && installed(m.id) === (tab === 'installed') && matchesModule(m));
  // Data of a module that is off, or of one this panel no longer knows (removed from the code).
  const leftover = Object.entries(sizes)
    .map(([id, rows]) => { const module = modules.find((m) => m.id === id); return { id, rows, module, canInstall: statuses[id] === 'inactive' }; })
    .filter(({ id, module }) => !installed(id) && matches(module ? t(module.name) : id));
  const visibleTabs: [Tab, string][] = [['installed', t('block_ui.modules.installed')], ['available', t('block_ui.modules.available')],
    ...(withData ? [['leftover', t('block_ui.modules.leftover', { count: leftover.length })] as [Tab, string]] : [])];

  const turnOff = (m: ModuleManifest) => {
    setSaveError(null);
    const also = dependentsOf(modules, m.id).filter((d) => moduleState[d] && !modules.find((x) => x.id === d)?.base);
    // A platform module always warns (it disappears from the whole organization), even with nothing dragged along.
    const rows = withData ? sizes[m.id] ?? 0 : 0;
    setWipe(false);
    if (also.length || isPlatform(m) || rows) setConfirmOff({ id: m.id, also, platform: isPlatform(m), rows });
    else setModuleEnabled(m.id, false);
  };

  // Drawn under the module being uninstalled, where the press was.
  const confirmBox = confirmOff && (
        <div role="alertdialog" className="mt-2 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm space-y-2">
          {confirmOff.also.length > 0 && <p>{t('block_ui.modules.confirm_off', { name: nameOf(confirmOff.id), others: confirmOff.also.map(nameOf).join(', ') })}</p>}
          {confirmOff.platform && <p className="text-muted-foreground">{t('block_ui.modules.platform_off')}</p>}
          {confirmOff.rows > 0 && <label className="flex items-center gap-2">
            <input type="checkbox" checked={wipe} onChange={(e) => setWipe(e.target.checked)} />
            {t('block_ui.modules.also_delete', { count: confirmOff.rows })}
          </label>}
          {confirmOff.rows > 0 && <p className="text-xs text-muted-foreground">{wipe ? t('block_ui.modules.delete_forever') : t('block_ui.modules.data_kept')}</p>}
          <div className="flex gap-2">
            <Button size="sm" variant="destructive" onClick={() => { setModuleEnabled(confirmOff.id, false); if (wipe) void removeData(confirmOff.id); setConfirmOff(null); }}>{t('block_ui.modules.disable')}</Button>
            <Button size="sm" variant="secondary" onClick={() => setConfirmOff(null)}>{t('common.cancel')}</Button>
          </div>
        </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground max-w-xl">{t('block_ui.modules.intro')}</p>
        {canEditLayout && <Button variant="secondary" onClick={() => requestEdit(device)}>✏ {t('block_ui.edit.open')}</Button>}
      </div>
      {shared.status === 'offline' && <p role="status" className="text-xs text-amber-500">{t('block_ui.modules.offline')}</p>}
      {saveError && <p role="alert" className="text-xs text-red-500">{saveError.detail?.message ?? t('block_ui.modules.save_error')}</p>}
      {locked && <p className="text-xs text-muted-foreground">{t('block_ui.modules.admin_only')}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label={t('block_ui.modules.tab')} className="flex max-w-full overflow-x-auto whitespace-nowrap rounded-full border border-[var(--color-border)]">
          {visibleTabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`px-4 py-1.5 text-sm ${tab === id ? 'bg-[var(--color-primary)] text-[var(--color-primary-foreground)]' : 'text-muted-foreground'}`}>{label}</button>
          ))}
        </div>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('block_ui.modules.search')} aria-label={t('block_ui.modules.search')}
          className="flex-1 min-w-[10rem] px-3 min-h-[36px] rounded-xl bg-[var(--surface-2)] border border-[var(--color-border)] text-foreground text-sm" />
      </div>
      {dataError && <p role="alert" className="text-xs text-red-500">{t('block_ui.modules.data_error')}</p>}
      {tab === 'leftover' && <LeftoverData items={leftover} locked={locked} onInstall={(id) => setModuleEnabled(id, true)} onDelete={removeData} />}
      {tab !== 'leftover' && !MODULE_KINDS.some((kind) => shownIn(kind).length) && <p className="text-sm text-muted-foreground">{t('block_ui.modules.none')}</p>}
      {tab !== 'leftover' && MODULE_KINDS.map((kind) => {
        const list = shownIn(kind);
        if (!list.length) return null;
        return (
          <section key={kind} className="bg-[var(--color-surface)] rounded-2xl border border-[var(--color-border)] overflow-hidden">
            <h3 className="px-4 py-2 text-xs font-semibold tracking-wide text-muted-foreground border-b border-[var(--color-border)]">{t(`block_ui.kind.${kind}`)} · {t(`block_ui.kind.${kind}_hint`)}</h3>
            <ul>
              {list.map((m) => {
                const status = statuses[m.id];
                return (
                  <li key={m.id} data-module={m.id} className="px-4 py-3 border-b last:border-b-0 border-[var(--color-border)]">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <span aria-hidden className={status === 'inactive' ? 'text-muted-foreground' : 'text-[var(--color-primary-light)]'}>{STATUS_DOT[status]}</span>
                      <span className="font-medium">{t(m.name)}</span>
                      <span className="text-xs text-muted-foreground">v{m.version}</span>
                      <span className="text-xs text-muted-foreground">{t(`block_ui.status.${status}`)}</span>
                      <div className="ml-auto flex gap-1">
                        {(!!m.settings?.some((s) => !s.hidden) || (m.Config && !locked)) && <Button size="sm" variant="ghost" aria-label={t('block_ui.edit.options', { name: t(m.name) })} onClick={() => setConfiguring(m)}>⚙</Button>}
                        {m.download && <Button size="sm" variant="ghost" aria-label={t('block_ui.modules.download_named', { name: t(m.name) })}
                          onClick={() => { setDownloadError(null); m.download!().catch(() => setDownloadError(m.id)); }}>⬇ {t('block_ui.modules.download')}</Button>}
                        <Button size="sm" variant="ghost" aria-expanded={info === m.id} aria-label={t('block_ui.modules.info', { name: t(m.name) })} onClick={() => setInfo(info === m.id ? null : m.id)}>ⓘ</Button>
                        {status === 'active' && <Button size="sm" variant="secondary" disabled={locked} title={locked ? t('block_ui.modules.admin_only') : undefined} onClick={() => turnOff(m)}>{t('block_ui.modules.disable')}</Button>}
                        {status === 'inactive' && <Button size="sm" disabled={locked} title={locked ? t('block_ui.modules.admin_only') : undefined} onClick={() => setModuleEnabled(m.id, true)}>{t('block_ui.modules.enable')}</Button>}
                      </div>
                    </div>
                    {(moduleKind(m) === 'blocks' || moduleKind(m) === 'both') && (blockTitles(m).length > 0 || screenTitles(m).length > 0) && (
                      <div className="mt-1 text-xs text-muted-foreground space-y-0.5">
                        {blockTitles(m).length > 0 && <p>{t('block_ui.kind.blocks_label')} {blockTitles(m).join(' · ')}</p>}
                        {screenTitles(m).length > 0 && <p>{t('block_ui.kind.screens_label')} {screenTitles(m).join(' · ')}</p>}
                        {moduleKind(m) === 'both' && fixedTitles(m).length > 0 && <p>{t('block_ui.kind.fixed_label')} {fixedTitles(m).join(' · ')}</p>}
                      </div>
                    )}
                    {isUsable(status) && screensOf(m).map((sc) => (
                      <MenuLevels key={sc.path} path={sc.path} to={sc.to} title={sc.title} hiddenInMenu={sc.hiddenInMenu}
                        orgValue={orgMenu[sc.path]} myValue={menuChoices[sc.path]} canOrg={shared.canEdit && shared.status === 'synced'}
                        onOrg={(v) => setOrgMenuChoice(sc.path, v)} onMine={(v) => setPageInMenu(sc.path, v)} onClear={() => clearPageInMenu(sc.path)} />
                    ))}
                    {downloadError === m.id && <p role="alert" className="mt-1 text-xs text-red-500">{t('block_ui.modules.download_error')}</p>}
                    {confirmOff?.id === m.id && confirmBox}
                    {tab === 'available' && <p className="mt-1 text-sm text-muted-foreground">{t(m.description)}</p>}
                    {info === m.id && (
                      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <dt>{t('common.description')}</dt><dd>{t(m.description)}</dd>
                        <dt>{t('block_ui.modules.requires')}</dt><dd>{m.requires?.map(nameOf).join(', ') || '—'}</dd>
                        <dt>{t('block_ui.modules.blocks')}</dt><dd>{m.blocks.map((b) => t(b.title)).join(', ') || '—'}</dd>
                      </dl>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {configuring && !(Config && locked) && (Config ? (
        <Modal open size="full" title={t(configuring.name)} onClose={() => setConfiguring(null)}>
          <Config />
        </Modal>
      ) : (
        <OptionsDialog title={t(configuring.name)} schema={configuring.settings ?? []} values={options[configuring.id] ?? {}}
          onSave={(v) => saveModuleOptions(configuring.id, v)} onClose={() => setConfiguring(null)} />
      ))}
    </div>
  );
}
