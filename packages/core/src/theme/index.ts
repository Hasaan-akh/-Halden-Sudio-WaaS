export { DEFAULT_THEME_CONFIG, DEMO_THEME_PRESETS } from './defaults.js';
export type { ThemePreset } from './defaults.js';

export {
  getContrastForeground,
  mergeThemeConfig,
  resolveThemeVariables,
  toThemeStyle,
} from './theme-vars.js';
export type { ThemeCssVariables, ThemeInput } from './theme-vars.js';

export { ThemeProvider } from './ThemeProvider.js';
export type { ThemeProviderProps } from './ThemeProvider.js';
