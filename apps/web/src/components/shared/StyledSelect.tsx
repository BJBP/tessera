/**
 * Tessera - StyledSelect
 * Dark-themed dropdown that replaces native <select> elements (whose option list
 * the browser cannot restyle). The panel renders in a portal at document.body,
 * positioned by the button's bounding rect, so no ancestor with `overflow` clips it.
 *
 * Usage:
 *   <StyledSelect
 *     value={status}
 *     onChange={setStatus}
 *     options={[{ value: 'all', label: 'All' }, { value: 'open', label: 'Open' }]}
 *   />
 */
import { useEffect, useRef, useState, useLayoutEffect, useId } from 'react';
import { createPortal } from 'react-dom';

export interface StyledSelectOption {
  value: string;
  label: string;
  /** Groups options under a non-clickable header (like <optgroup>); options must come consecutively per group. */
  group?: string;
}

interface StyledSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: StyledSelectOption[];
  placeholder?: string;
  className?: string;
  /** 'sm' = compact padding and text, for tight numeric selects. */
  size?: 'md' | 'sm';
  disabled?: boolean;
  title?: string;
  ariaLabel?: string;
}

export default function StyledSelect({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  className = '',
  size = 'md',
  disabled = false,
  title,
  ariaLabel,
}: StyledSelectProps) {
  const valueId = useId();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; openUp: boolean } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const sm = size === 'sm';

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const updatePosition = () => {
      const rect = triggerRef.current!.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < 200 && rect.top > spaceBelow;
      if (rect.bottom < 0 || rect.top > window.innerHeight) { setOpen(false); return; }
      setCoords({ top: openUp ? rect.top - 8 : rect.bottom + 8, left: rect.left, width: rect.width, openUp });
    };
    updatePosition();
    const observer = new ResizeObserver(() => updatePosition());
    observer.observe(triggerRef.current);
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    window.visualViewport?.addEventListener('resize', updatePosition);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
      window.visualViewport?.removeEventListener('resize', updatePosition);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current && !triggerRef.current.contains(target) && panelRef.current && !panelRef.current.contains(target)) setOpen(false);
    };
    const handleKeys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setOpen(false); triggerRef.current?.focus(); }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const items = Array.from(panelRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);
        const current = items.indexOf(document.activeElement as HTMLButtonElement);
        const next = (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items[next]?.focus();
      }
    };
    document.addEventListener('keydown', handleKeys);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeys);
    };
  }, [open]);

  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  const selected = options.find((o) => o.value === value);
  const panelWidth = coords ? `min(${coords.width}px, calc(100vw - 16px))` : undefined;
  const panelTop = coords ? `clamp(8px, ${coords.top}px, calc(100dvh - 48px))` : undefined;

  return (
    <div className={`relative max-w-full ${className}`}>
      <button
        ref={triggerRef}
        data-select-trigger
        aria-label={ariaLabel}
        aria-describedby={ariaLabel ? valueId : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        type="button"
        disabled={disabled}
        title={title}
        onClick={() => setOpen((o) => !o)}
        className={`w-full bg-surface-2 border text-left flex items-center justify-between gap-2 transition-colors ${
          sm ? 'px-2 py-1 rounded-lg' : 'px-4 py-3 rounded-xl'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${
          open ? 'border-[color-mix(in_srgb,var(--color-primary)_50%,transparent)]' : 'border-border hover:border-white/20'
        }`}
      >
        <span id={valueId} className={`truncate flex items-center gap-2 ${sm ? 'text-xs' : 'text-sm'} ${selected ? 'text-foreground' : 'text-muted-foreground'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <span className="text-xs text-muted-foreground transition-transform shrink-0">{open ? '▲' : '▼'}</span>
      </button>

      {open && coords && createPortal(
        <div
          ref={panelRef}
          data-select-panel
          data-select-label={ariaLabel}
          data-modal-owner={triggerRef.current?.closest('[role="dialog"]')?.id}
          style={{
            position: 'fixed',
            top: coords.openUp ? undefined : panelTop,
            bottom: coords.openUp ? `max(8px, calc(100dvh - ${coords.top}px))` : undefined,
            left: `clamp(8px, ${coords.left}px, calc(100vw - ${panelWidth} - 8px))`,
            width: panelWidth,
            maxHeight: coords.openUp ? `min(288px, ${Math.max(40, coords.top - 8)}px)` : `max(40px, min(288px, calc(100dvh - ${panelTop} - 8px)))`,
          }}
          className={`z-[9999] max-h-72 overflow-y-auto bg-background-alt border border-border rounded-xl shadow-2xl ${sm ? 'py-1' : 'py-1.5'}`}
        >
          {options.map((opt, i) => (
            <div key={opt.value}>
              {opt.group && opt.group !== options[i - 1]?.group && (
                <div className="px-4 pt-2 pb-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">{opt.group}</div>
              )}
              <button
                type="button"
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={`w-full rounded-lg flex items-center gap-2 text-left transition-colors mx-1.5 ${
                  sm ? 'px-2 py-1.5 text-xs' : 'px-2.5 py-2 text-sm'
                } ${
                  opt.value === value
                    ? 'bg-[color-mix(in_srgb,var(--color-primary)_20%,transparent)] text-[var(--color-primary-light)]'
                    : 'text-muted-foreground hover:bg-surface-2 hover:text-foreground'
                }`}
                style={{ width: 'calc(100% - 0.75rem)' }}
              >
                {opt.value === value && <span className="ml-auto text-xs shrink-0">✓</span>}
                <span className="truncate">{opt.label}</span>
              </button>
            </div>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}
