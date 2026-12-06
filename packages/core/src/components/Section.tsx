import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../utils/cn.js';

export type SectionSpacing = 'none' | 'sm' | 'md' | 'lg';
export type SectionSurface = 'default' | 'surface' | 'primary';

export interface SectionProps extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'div' | 'article';
  spacing?: SectionSpacing;
  surface?: SectionSurface;
  children: ReactNode;
}

const SPACING_CLASSES: Record<SectionSpacing, string> = {
  none: 'py-0',
  sm: 'py-[var(--hs-section-py-sm)]',
  md: 'py-[var(--hs-section-py-md)]',
  lg: 'py-[var(--hs-section-py-lg)]',
};

const SURFACE_CLASSES: Record<SectionSurface, string> = {
  default: 'bg-brand-background text-brand-text',
  surface: 'bg-brand-surface text-brand-text',
  primary: 'bg-brand-primary text-brand-on-primary',
};

export function Section({
  as: Component = 'section',
  spacing = 'md',
  surface = 'default',
  className,
  children,
  ...props
}: SectionProps) {
  return (
    <Component
      className={cn(SPACING_CLASSES[spacing], SURFACE_CLASSES[surface], className)}
      {...props}
    >
      {children}
    </Component>
  );
}
