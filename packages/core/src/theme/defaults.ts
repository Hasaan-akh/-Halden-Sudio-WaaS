import type { BrandingThemeConfig } from '@halden-studio/shared-types';

export const DEFAULT_THEME_CONFIG: BrandingThemeConfig = {
  colors: {
    primary: '#1e293b',
    secondary: '#334155',
    accent: '#2563eb',
    background: '#ffffff',
    surface: '#f8fafc',
    text: '#0f172a',
    mutedText: '#475569',
  },
  typography: {
    headingFont:
      'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    bodyFont:
      'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    scale: 'standard',
  },
  borderRadius: 'md',
  colorMode: 'light',
};

export interface ThemePreset {
  id: 'slate-studio' | 'warm-editorial' | 'midnight-contrast';
  label: string;
  description: string;
  theme: BrandingThemeConfig;
}

export const DEMO_THEME_PRESETS: readonly ThemePreset[] = [
  {
    id: 'slate-studio',
    label: 'Slate Studio (Default)',
    description: 'Clean neutral light palette with balanced spacing and medium radius.',
    theme: DEFAULT_THEME_CONFIG,
  },
  {
    id: 'warm-editorial',
    label: 'Warm Editorial',
    description: 'Warm ivory surfaces, serif display headings, and crisp corners.',
    theme: {
      colors: {
        primary: '#7c2d12',
        secondary: '#44403c',
        accent: '#d97706',
        background: '#fffbeb',
        surface: '#fef3c7',
        text: '#1c1917',
        mutedText: '#57534e',
      },
      typography: {
        headingFont: 'Georgia, Cambria, "Times New Roman", Times, serif',
        bodyFont:
          'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        scale: 'relaxed',
      },
      borderRadius: 'sm',
      colorMode: 'light',
    },
  },
  {
    id: 'midnight-contrast',
    label: 'Midnight Contrast',
    description: 'High-contrast dark surface theme with pill-rounded controls.',
    theme: {
      colors: {
        primary: '#38bdf8',
        secondary: '#1e293b',
        accent: '#a855f7',
        background: '#09090b',
        surface: '#18181b',
        text: '#fafafa',
        mutedText: '#a1a1aa',
      },
      typography: {
        headingFont:
          'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        bodyFont:
          'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        scale: 'compact',
      },
      borderRadius: 'full',
      colorMode: 'dark',
    },
  },
];
