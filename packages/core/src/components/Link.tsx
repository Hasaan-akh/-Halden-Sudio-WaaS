import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { cn } from '../utils/cn.js';
import {
  getButtonClassNames,
  type ButtonSize,
  type ButtonVariant,
} from './Button.js';

export type LinkVariant = 'default' | 'muted' | 'nav' | 'button';

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: LinkVariant;
  buttonVariant?: ButtonVariant;
  buttonSize?: ButtonSize;
  external?: boolean;
  children: ReactNode;
}

const LINK_VARIANT_CLASSES: Record<Exclude<LinkVariant, 'button'>, string> = {
  default:
    'text-brand-accent underline underline-offset-4 hover:opacity-80 transition-opacity',
  muted:
    'text-brand-muted hover:text-brand-text underline underline-offset-4 transition-colors',
  nav: 'text-brand-text hover:text-brand-accent font-medium transition-colors no-underline',
};

export function Link({
  href,
  variant = 'default',
  buttonVariant = 'primary',
  buttonSize = 'md',
  external = false,
  rel,
  target,
  className,
  children,
  ...props
}: LinkProps) {
  const resolvedTarget = external ? (target ?? '_blank') : target;
  const resolvedRel = external
    ? (rel ?? 'noopener noreferrer')
    : rel;

  const variantClasses =
    variant === 'button'
      ? getButtonClassNames({ variant: buttonVariant, size: buttonSize })
      : cn(
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent rounded-sm',
          LINK_VARIANT_CLASSES[variant]
        );

  return (
    <a
      href={href}
      target={resolvedTarget}
      rel={resolvedRel}
      className={cn(variantClasses, className)}
      {...props}
    >
      {children}
    </a>
  );
}
