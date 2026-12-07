/**
 * Tessera - Modal
 * Generic modal wrapper: backdrop, panel, focus trapping and Escape to close.
 *
 * Usage:
 *   <Modal open={isOpen} onClose={handleClose} title="Edit" size="md">
 *     <form>...</form>
 *   </Modal>
 */
import { useEffect, useRef, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createPortal } from 'react-dom';
import Button from './Button';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

const sizeMap: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-6xl',
};

export function ModalFooter({ children, className = '', helperText }: { children: React.ReactNode; className?: string; helperText?: string }) {
  return (
    <div className={`bg-[color-mix(in_srgb,var(--color-surface-elevated)_60%,transparent)] border-t border-border px-4 sm:px-6 py-4 flex flex-wrap gap-3 items-center justify-between rounded-b-2xl shrink-0 ${className}`}>
      {helperText && <span className="text-[11px] text-muted-foreground">{helperText}</span>}
      <div className="flex flex-wrap items-center gap-2 ml-auto">{children}</div>
    </div>
  );
}

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  size = 'md',
  showCloseButton = true,
  className = '',
  overlayClassName = '',
  contentClassName = '',
  ariaLabel = 'Dialog',
  closeOnOverlayClick = true,
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: string;
  icon?: string | React.ReactNode;
  children: React.ReactNode;
  size?: ModalSize;
  showCloseButton?: boolean;
  className?: string;
  overlayClassName?: string;
  contentClassName?: string;
  ariaLabel?: string;
  closeOnOverlayClick?: boolean;
}) {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [shown, setShown] = useState(false);

  // Focus management and Escape handling while open.
  useEffect(() => {
    if (!open) { setShown(false); return; }
    const panel = panelRef.current;
    if (!panel) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () => Array.from(panel.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]')).filter((el) => el.getClientRects().length > 0);
    const frame = requestAnimationFrame(() => (focusable()[0] ?? panel).focus());
    setShown(true);
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeRef.current(); }
      if (event.key === 'Tab') {
        const items = focusable(), first = items[0], last = items[items.length - 1];
        if (!first) { event.preventDefault(); panel.focus(); }
        else if (!items.includes(document.activeElement as HTMLElement) || (event.shiftKey && document.activeElement === first)) { event.preventDefault(); last!.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', keyboard, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', keyboard, true);
      if (previous?.isConnected) previous.focus();
      setShown(false);
    };
  }, [open]);

  if (!open && !shown) return null;

  const headerClasses = 'bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)] border-b border-border px-4 sm:px-6 py-4 rounded-t-2xl flex items-center gap-3 shrink-0';

  return createPortal(
    <div
      className={`fixed inset-0 bg-black/60 flex items-center justify-center z-[9000] overflow-auto overscroll-contain p-2 sm:p-4 ${overlayClassName}`}
      onClick={closeOnOverlayClick ? onClose : undefined}
    >
      <div
        ref={panelRef}
        id={`${titleId}-panel`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : ariaLabel}
        tabIndex={-1}
        className={`text-foreground bg-surface rounded-2xl border border-border w-full ${sizeMap[size]} max-h-full min-h-0 min-w-0 flex flex-col shadow-2xl shadow-black/40 ${className} ${shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 transition-all duration-200'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className={headerClasses}>
            {icon && (
              <div className="flex items-center justify-center text-2xl border border-[color-mix(in_srgb,var(--color-primary)_20%,transparent)] rounded-xl bg-[color-mix(in_srgb,var(--color-primary)_15%,transparent)] text-[var(--color-primary-light)] p-1">
                {typeof icon === 'string' ? <i className={icon}></i> : icon}
              </div>
            )}
            <div className="flex-1 min-w-0 break-words">
              <h2 id={titleId} className="text-lg font-bold text-foreground tracking-tight">{title}</h2>
              {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
            </div>
            {showCloseButton && (
              <Button aria-label={t('common.close')} variant="ghost" size="icon-sm" onClick={onClose} className="text-muted-foreground hover:text-foreground">
                ×
              </Button>
            )}
          </div>
        )}
        <div className={`flex-1 min-h-0 min-w-0 overflow-auto overscroll-contain ${contentClassName}`}>{children}</div>
      </div>
    </div>,
    document.body
  );
}
