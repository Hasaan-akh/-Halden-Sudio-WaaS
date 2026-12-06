import type { ReactNode } from 'react';
import { cn } from '../utils/cn.js';
import { mergeThemeConfig, toThemeStyle, type ThemeInput } from './theme-vars.js';

export interface ThemeProviderProps {
  theme?: ThemeInput;
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section';
}

export function ThemeProvider({
  theme,
  children,
  className,
  as: Component = 'div',
}: ThemeProviderProps) {
  const merged = mergeThemeConfig(theme);
  const style = toThemeStyle(merged);

  return (
    <Component
      data-theme-mode={merged.colorMode}
      style={style}
      className={cn(
        'bg-brand-background font-body text-base leading-[var(--hs-leading-normal)] text-brand-text antialiased',
        className
      )}
    >
      {children}
    </Component>
  );
}
