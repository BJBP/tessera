/**
 * Tessera - Input
 * Thin wrapper over the native <input>. A real <input> can be styled fully
 * with CSS, so this only homogenizes the className: same value/onChange/type as always.
 *
 * Usage:
 *   <Input value={x} onChange={e => setX(e.target.value)} placeholder="..." />
 *   <Input size="sm" ... />     // compact padding and text, for tight rows
 *   <Input hasError ... />      // red border for validation errors
 */
import { forwardRef } from 'react';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** 'sm' = compact padding and text (not the HTML `size` attribute) */
  size?: 'md' | 'sm';
  hasError?: boolean;
}

const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className = '', size = 'md', hasError = false, ...props },
  ref
) {
  const sm = size === 'sm';
  return (
    <input
      ref={ref}
      className={[
        'w-full min-w-0 max-w-full bg-[color-mix(in_srgb,var(--color-surface)_80%,transparent)] border text-foreground placeholder:text-muted-foreground focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed',
        sm ? 'px-2 py-1 text-base sm:text-xs rounded-lg' : 'px-4 py-2.5 text-base sm:text-sm rounded-xl',
        hasError
          ? 'border-red-500/60 focus:border-red-400'
          : 'border-border focus:border-[color-mix(in_srgb,var(--color-primary)_50%,transparent)]',
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    />
  );
});

export default Input;
