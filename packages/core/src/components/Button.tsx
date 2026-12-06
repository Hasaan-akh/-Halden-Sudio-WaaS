import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../utils/cn.js';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-primary text-brand-on-primary border border-transparent hover:opacity-90 shadow-token-sm',
  secondary:
    'bg-brand-secondary text-brand-on-secondary border border-transparent hover:opacity-90 shadow-token-sm',
  accent:
    'bg-brand-accent text-brand-on-accent border border-transparent hover:opacity-90 shadow-token-sm',
  outline:
    'bg-transparent text-brand-text border border-brand-border hover:bg-brand-surface',
  ghost: 'bg-transparent text-brand-text border border-transparent hover:bg-brand-surface',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-sm',
  md: 'px-5 py-2.5 text-base',
  lg: 'px-6 py-3.5 text-lg',
};

export function getButtonClassNames(
  { variant = 'primary', size = 'md', fullWidth = false }: ButtonStyleOptions = {},
  className?: string
): string {
  return cn(
    'inline-flex items-center justify-center gap-2 font-medium leading-none',
    'rounded-control transition-opacity duration-150 cursor-pointer',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent',
    'disabled:pointer-events-none disabled:opacity-50',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    fullWidth && 'w-full',
    className
  );
}

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    ButtonStyleOptions {
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClassNames({ variant, size, fullWidth }, className)}
      {...props}
    >
      {children}
    </button>
  );
}
