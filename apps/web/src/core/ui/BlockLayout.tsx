/**
 * Page frame built from zones: left bar, top bar, the page itself and the right panel. Uses the saved layout of
 * the current device, or the draft while editing (the 📱 draft is previewed in a phone-wide frame).
 */
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Modal } from '../../components/shared';
import { zoneBlocks, type ZoneId } from '../layout';
import type { PageSlots } from '../types';
import { isUsable, useDevice, useModuleStatuses, useUi } from './context';
import EditorBar from './EditorBar';
import Zone from './Zone';

const PHONE_PREVIEW_PX = 420;
const TAP = 'min-h-[44px] min-w-[44px]';

interface Props {
  page: PageSlots;
  /** Page blocks the current page draws over its content; pageLeft/pageRight only edit when it has some. */
  pageBlockIds?: string[];
  children: ReactNode;
  fullHeight?: boolean;
  viewportFrame?: boolean;
  hasFeature: (feature: string) => boolean;
}

export default function BlockLayout({ page, pageBlockIds, children, fullHeight, viewportFrame, hasFeature }: Props) {
  const device = useDevice();
  const editing = useUi((s) => s.editing);
  const saved = useUi((s) => s.layout);
  const statuses = useModuleStatuses(hasFeature);
  const [dragging, setDragging] = useState<string | null>(null);
  const shownDevice = editing?.device ?? device;
  const layout = (editing?.draft ?? saved)[shownDevice];
  const phonePreview = !!editing && shownDevice === 'mobile' && device === 'desktop';
  const blocks = useUi((s) => s.blocks);
  const blockModule = useUi((s) => s.blockModule);
  const requestEdit = useUi((s) => s.requestEdit);
  const startEdit = useUi((s) => s.startEdit);
  const chooser = useUi((s) => s.chooser);
  const closeChooser = useUi((s) => s.closeChooser);
  const screenEditor = useUi((s) => s.screenEditor);
  const { t } = useTranslation();
  // Over-the-page zones (pageLeft, pageRight) only exist while editing a page that supplies page blocks.
  const hasPageBlocks = (pageBlockIds?.length ?? 0) > 0;
  // Always a way back into the editor, even after hiding every block that offers it.
  const editorReachable = layout.some((p) => !p.hidden && isUsable(statuses[blockModule[p.block]])
    && blocks.find((b) => b.id === p.block)?.opensEditor);
  const hasBottomBar = zoneBlocks(layout, 'bottom').length > 0;
  const zone = (id: ZoneId) => (
    <Zone zone={id} placements={zoneBlocks(layout, id)} statuses={statuses} page={page} dragging={dragging} onDrag={setDragging}
      device={shownDevice} />
  );

  return (
    // Always viewport-high: the bars stay in place and only the page scrolls (the left bar is not fixed here).
    <div data-block-ui className={`h-dvh flex flex-col bg-[var(--color-background)] text-foreground overflow-hidden`}>
      <EditorBar />
      {!editing && !editorReachable && (
        <button onClick={() => requestEdit(device)} aria-label={t('block_ui.edit.open')} title={t('block_ui.edit.open')}
          className="fixed left-2 bottom-2 z-[400] w-8 h-8 grid place-items-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/80 text-muted-foreground hover:text-foreground">✏</button>
      )}
      <div className={`flex-1 min-h-0 flex w-full ${phonePreview ? 'mx-auto border-x border-[var(--color-border)]' : ''}`}
        style={phonePreview ? { maxWidth: PHONE_PREVIEW_PX } : undefined}>
        {zone('left')}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {zone('top')}
          {/* On mobile (and its preview) the right panel goes under the page, whatever the window width. */}
          <div className={`flex-1 min-h-0 flex ${shownDevice === 'mobile' ? 'flex-col' : 'flex-row'}`}>
            <div className={`flex-1 min-h-0 min-w-0 relative ${fullHeight ? 'overflow-hidden' : 'overflow-y-auto'}`}>
              {children}
              {/* Editor only: drop targets over the page for blocks the page draws itself (e.g. the map panel).
                  Only when the page supplies page blocks; otherwise the page has no over-the-page zones. */}
              {editing && hasPageBlocks && (
                <div className="absolute inset-x-2 top-2 z-[390] flex justify-between gap-2 pointer-events-none">
                  <div className="pointer-events-auto">{zone('pageLeft')}</div>
                  <div className="pointer-events-auto">{zone('pageRight')}</div>
                </div>
              )}
            </div>
            {zone('right')}
          </div>
          {zone('bottom')}
          {/* The tab bar already keeps clear of the phone's bottom edge. */}
          {viewportFrame && !hasBottomBar && <div aria-hidden="true" data-viewport-frame className="shrink-0 relative border-t border-[var(--color-border)] bg-[var(--color-surface)]" style={{ height: 'calc(8px + env(safe-area-inset-bottom, 0px))' }}>
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          </div>}
        </div>
      </div>
      {/* While a block screen is on screen, the frame's ✏ asks what to edit before opening anything. */}
      <Modal open={chooser !== null} onClose={closeChooser} title={t('block_ui.edit.chooser_title')} size="sm">
        <div className="grid gap-2 p-4">
          <Button variant="secondary" className={TAP}
            onClick={() => { const open = screenEditor; closeChooser(); open?.(); }}>
            {t('block_ui.edit.chooser_screen')}
          </Button>
          <Button variant="secondary" className={TAP}
            onClick={() => { const d = chooser; closeChooser(); if (d) startEdit(d); }}>
            {t('block_ui.edit.chooser_frame')}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
