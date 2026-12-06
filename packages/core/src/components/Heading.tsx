import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../utils/cn.js';

export type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4';
export type HeadingSize = 'display' | 'xl' | 'lg' | 'md' | 'sm';
export type HeadingTone = 'default' | 'muted' | 'inverse';

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: HeadingLevel;
  size?: HeadingSize;
  tone?: HeadingTone;
  children: ReactNode;
}

const SIZE_CLASSES: Record<HeadingSize, string> = {
  display: 'text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[var(--hs-leading-tight)]',
  xl: 'text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight leading-[var(--hs-leading-tight)]',
  lg: 'text-xl sm:text-2xl font-semibold tracking-tight leading-snug',
  md: 'text-lg sm:text-xl font-semibold leading-snug',
  sm: 'text-base sm:text-lg font-semibold leading-snug',
};

const TONE_CLASSES: Record<HeadingTone, string> = {
  default: 'text-brand-text',
  muted: 'text-brand-muted',
  inverse: 'text-brand-on-primary',
};

export function Heading({
  as: Component = 'h2',
  size = 'lg',
  tone = 'default',
  className,
  children,
  ...props
}: HeadingProps) {
  return (
    <Component
      className={cn('font-heading', SIZE_CLASSES[size], TONE_CLASSES[tone], className)}
      {...props}
    >
      {children}
    </Component>
  );
}
