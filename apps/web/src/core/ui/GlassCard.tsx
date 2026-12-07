/**
 * A card whose surface can be glass or curved glass (block screens). It measures its own
 * size with a ResizeObserver and, for «Vidrio curvo» on a Chromium browser, draws a LensFilter with a unique id and
 * hands that id to glassStyle. Without lens support it falls back to plain glass. Defined at module level: it is never
 * created inside another component, so it keeps its state across redraws.
 */
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import LensFilter from '../../components/LensFilter';
import { glassStyle, lensSupported } from '../../core/glass';

interface Props {
  /** The `{ effect, alpha, blur }` glassStyle understands (see lookOf). */
  settings: Record<string, unknown> | undefined;
  /** Base card style (size, order, borders…); the glass background/filter are applied over it. */
  style?: CSSProperties;
  className?: string;
  children?: ReactNode;
}

export default function GlassCard({ settings, style, className, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) setSize({ w: r.width, h: r.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // useId may contain «:», which is not valid in a CSS url(#…) reference: strip it.
  const rawId = useId();
  const lensId = `glass-card-lens-${rawId.replace(/:/g, '')}`;
  const curved = lensSupported() && (settings as { effect?: string } | undefined)?.effect === 'curved';
  const g = glassStyle(settings, curved ? lensId : undefined);
  const glassy = !!g.background;

  return (
    <div ref={ref} className={className} style={{ ...style, ...(glassy ? { background: g.background, backdropFilter: g.backdropFilter } : {}) }}>
      {curved && <LensFilter id={lensId} width={size.w} height={size.h} />}
      {children}
    </div>
  );
}
