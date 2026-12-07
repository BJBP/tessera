/**
 * Tessera - Button
 * Thin wrapper over <button> with canonical classes per semantic variant.
 * Same onClick/disabled/type/children as always; only the className is homogenized.
 *
 * Variants:
 *   primary     - main CTA (Save, Create...)
 *   secondary   - neutral action with border (default)
 *   ghost       - no background, muted text (Cancel, action links)
 *   destructive - red, for delete/reject/disable
 *   success     - green, for confirm/approve/activate
 *
 * Usage:
 *   <Button variant="primary" onClick={save}>Save</Button>
 *   <Button size="icon" variant="ghost" onClick={onClose}>✕</Button>
 */
import { forwardRef } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'success';
export type ButtonSize = 'md' | 'sm' | 'icon' | 'icon-sm';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-primary hover:bg-primary-light text-primary-foreground',
  secondary: 'bg-surface-elevated hover:bg-surface-3 border border-border text-foreground hover:text-foreground',
  ghost: 'bg-transparent hover:bg-surface-3 text-muted-foreground hover:text-foreground',
  destructive: 'bg-red-500/10 hover:bg-red-500/20 text-red-300 hover:text-red-400 border border-transparent hover:border-red-500/15',
  success: 'bg-green-500/10 hover:bg-green-500/20 text-green-300 hover:text-green-400 border border-transparent hover:border-green-500/15',
};

const sizeStyles: Record<ButtonSize, string> = {
  md: 'px-4 py-2 text-sm gap-2 rounded-xl',
  sm: 'px-3 py-1.5 text-xs gap-1.5 rounded-lg',
  icon: 'w-10 h-10 justify-center rounded-xl shrink-0',
  'icon-sm': 'w-8 h-8 justify-center rounded-lg shrink-0',
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className = '', variant = 'secondary', size = 'md', type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={[
        'inline-flex items-center font-medium transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 max-w-full whitespace-normal text-center break-words',
        sizeStyles[size],
        variantStyles[variant],
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    />
  );
});

export default Button;
