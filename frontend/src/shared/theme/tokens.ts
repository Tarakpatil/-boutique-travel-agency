import { createTheme, type Theme } from '@mui/material/styles';
import type { DesignTokens } from '@/shared/api/types';

export const FALLBACK_TOKENS: DesignTokens = {
  meta: { version: '1.0.0', brand: 'Wayfarer Trails' },
  radius: { sm: 6, md: 12, lg: 20 },
  spacing: { unit: 8 },
  light: {
    'color.surface.default': '#FAFAF7',
    'color.surface.muted': '#F0EFEB',
    'color.surface.elevated': '#FFFFFF',
    'color.text.primary': '#1F2A2E',
    'color.text.secondary': '#5B6B73',
    'color.brand.primary': '#0F6A6A',
    'color.brand.contrast': '#FFFFFF',
    'color.border.default': '#D7DEDF',
    'color.state.success': '#2E7D5B',
    'color.state.warning': '#B26A00',
    'color.state.error': '#B83A3A',
    'color.state.info': '#2A6F97',
    'color.focus.ring': '#1A8C8C',
  },
  dark: {
    'color.surface.default': '#141A1C',
    'color.surface.muted': '#1C2427',
    'color.surface.elevated': '#202A2D',
    'color.text.primary': '#EDF2F2',
    'color.text.secondary': '#B7C5C8',
    'color.brand.primary': '#4DB6AC',
    'color.brand.contrast': '#0F1A1A',
    'color.border.default': '#344247',
    'color.state.success': '#7BC7A3',
    'color.state.warning': '#F2C16D',
    'color.state.error': '#F08A8A',
    'color.state.info': '#7CC0E0',
    'color.focus.ring': '#7DD3CF',
  },
};

type TokenMap = Record<string, string>;

function tokenValue(map: TokenMap, key: string, fallback: string): string {
  return map[key] ?? fallback;
}

function numberValue(map: Record<string, unknown>, key: string, fallback: number): number {
  const value = map[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function normalizeTokens(input: DesignTokens | null | undefined): DesignTokens {
  if (!input || typeof input !== 'object') return FALLBACK_TOKENS;
  return {
    meta: { ...FALLBACK_TOKENS.meta, ...input.meta },
    radius: { ...FALLBACK_TOKENS.radius, ...input.radius },
    spacing: { ...FALLBACK_TOKENS.spacing, ...input.spacing },
    light: { ...FALLBACK_TOKENS.light, ...input.light },
    dark: { ...FALLBACK_TOKENS.dark, ...input.dark },
  };
}

export function buildTheme(tokens: DesignTokens, mode: 'light' | 'dark'): Theme {
  const palette = mode === 'dark' ? tokens.dark : tokens.light;
  const fallback = mode === 'dark' ? FALLBACK_TOKENS.dark : FALLBACK_TOKENS.light;
  const radius = numberValue(tokens.radius as Record<string, unknown>, 'md', FALLBACK_TOKENS.radius.md ?? 12);
  const spacingUnit = numberValue(tokens.spacing as Record<string, unknown>, 'unit', FALLBACK_TOKENS.spacing.unit ?? 8);

  return createTheme({
    palette: {
      mode,
      primary: {
        main: tokenValue(palette, 'color.brand.primary', fallback['color.brand.primary'] ?? '#0F6A6A'),
        contrastText: tokenValue(palette, 'color.brand.contrast', fallback['color.brand.contrast'] ?? '#FFFFFF'),
      },
      background: {
        default: tokenValue(palette, 'color.surface.default', fallback['color.surface.default'] ?? '#FFFFFF'),
        paper: tokenValue(palette, 'color.surface.elevated', fallback['color.surface.elevated'] ?? '#FFFFFF'),
      },
      text: {
        primary: tokenValue(palette, 'color.text.primary', fallback['color.text.primary'] ?? '#000000'),
        secondary: tokenValue(palette, 'color.text.secondary', fallback['color.text.secondary'] ?? '#555555'),
      },
      divider: tokenValue(palette, 'color.border.default', fallback['color.border.default'] ?? '#CCCCCC'),
      success: { main: tokenValue(palette, 'color.state.success', fallback['color.state.success'] ?? '#2E7D5B') },
      warning: { main: tokenValue(palette, 'color.state.warning', fallback['color.state.warning'] ?? '#B26A00') },
      error: { main: tokenValue(palette, 'color.state.error', fallback['color.state.error'] ?? '#B83A3A') },
      info: { main: tokenValue(palette, 'color.state.info', fallback['color.state.info'] ?? '#2A6F97') },
    },
    shape: { borderRadius: radius },
    spacing: spacingUnit,
    typography: {
      fontFamily: '"Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      h1: { fontWeight: 700, letterSpacing: '-0.02em' },
      h2: { fontWeight: 700, letterSpacing: '-0.01em' },
      h3: { fontWeight: 650 },
      button: { fontWeight: 600, textTransform: 'none' },
    },
    components: {
      MuiButton: {
        styleOverrides: { root: { minHeight: 44, borderRadius: radius } },
      },
      MuiIconButton: {
        styleOverrides: { root: { minWidth: 44, minHeight: 44 } },
      },
      MuiTextField: {
        defaultProps: { variant: 'outlined', fullWidth: true },
      },
      MuiOutlinedInput: {
        styleOverrides: { root: { borderRadius: radius } },
      },
      MuiPaper: {
        styleOverrides: { rounded: { borderRadius: radius } },
      },
      MuiChip: {
        styleOverrides: { root: { borderRadius: radius } },
      },
    },
  });
}
