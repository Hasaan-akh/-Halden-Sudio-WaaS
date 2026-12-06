import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../utils/cn.js';

export type ContainerSize = 'narrow' | 'default' | 'wide' | 'full';

export interface ContainerProps extends HTMLAttributes<HTMLDivElement> {
  size?: ContainerSize;
  children: ReactNode;
}

const SIZE_CLASSES: Record<ContainerSize, string> = {
  narrow: 'max-w-3xl',
  default: 'max-w-6xl',
  wide: 'max-w-7xl',
  full: 'max-w-none',
};

export function Container({
  size = 'default',
  className,
  children,
  ...props
}: ContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-[var(--hs-container-px)]',
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
