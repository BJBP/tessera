/**
 * Background port: a small React context that lets a background block publish a value (for example a map) and the
 * blocks drawn on top of it read that value. The provider lives in core, so any module can use it without importing
 * another module.
 *
 * - `BackgroundPortProvider` holds a `kind -> value` map in state.
 * - `useProvideBackgroundPort(kind, value)` publishes a background's value and removes it on unmount or when `value`
 *   becomes null.
 * - `useBackgroundPort<T>(kind)` reads a value and re-renders when it changes; outside a provider it returns null.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type BackgroundPortValues = Map<string, unknown>;

interface BackgroundPortContextValue {
  values: BackgroundPortValues;
  set: (kind: string, value: unknown | null) => void;
}

const BackgroundPortContext = createContext<BackgroundPortContextValue | null>(null);

export function BackgroundPortProvider({ children }: { children: ReactNode }) {
  const [values, setValues] = useState<BackgroundPortValues>(() => new Map());

  const set = useCallback((kind: string, value: unknown | null) => {
    setValues((prev) => {
      const has = prev.has(kind);
      if (value === null) {
        if (!has) return prev;
        const next = new Map(prev);
        next.delete(kind);
        return next;
      }
      if (has && prev.get(kind) === value) return prev;
      const next = new Map(prev);
      next.set(kind, value);
      return next;
    });
  }, []);

  const ctx = useMemo<BackgroundPortContextValue>(() => ({ values, set }), [values, set]);
  return <BackgroundPortContext.Provider value={ctx}>{children}</BackgroundPortContext.Provider>;
}

/** A background block publishes its value under `kind`; it is removed on unmount or when `value` is null. */
export function useProvideBackgroundPort(kind: string, value: unknown | null): void {
  const set = useContext(BackgroundPortContext)?.set;
  useEffect(() => {
    if (!set) return;
    set(kind, value);
    return () => set(kind, null);
  }, [set, kind, value]);
}

/** A block on top reads the value published under `kind`; re-renders when it changes, null outside a provider. */
export function useBackgroundPort<T>(kind: string): T | null {
  const ctx = useContext(BackgroundPortContext);
  if (!ctx) return null;
  return (ctx.values.get(kind) as T | undefined) ?? null;
}
