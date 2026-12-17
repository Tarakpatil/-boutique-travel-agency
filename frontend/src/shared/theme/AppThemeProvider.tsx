import { useEffect, useMemo, useState, type ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import GlobalStyles from '@mui/material/GlobalStyles';
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { api } from '@/shared/api/http';
import type { DesignTokens } from '@/shared/api/types';
import { ThemeModeProvider, useThemeMode } from './ThemeModeContext';
import { buildTheme, FALLBACK_TOKENS, normalizeTokens } from './tokens';

function ThemedApp({ children }: { children: ReactNode }) {
  const { resolvedMode } = useThemeMode();
  const [tokens, setTokens] = useState<DesignTokens>(FALLBACK_TOKENS);

  useEffect(() => {
    let active = true;
    api
      .get<DesignTokens>('/theme/tokens')
      .then((response) => {
        if (active) setTokens(normalizeTokens(response.data));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const theme = useMemo(() => buildTheme(tokens, resolvedMode), [tokens, resolvedMode]);

  return (
    <MuiThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalStyles
        styles={{
          'html, body, #root': { minHeight: '100%' },
          ':focus-visible': {
            outline: '3px solid currentColor',
            outlineOffset: '2px',
          },
          '.skip-link': {
            position: 'absolute',
            left: '-9999px',
            top: 0,
            zIndex: 9999,
            padding: '8px 12px',
            background: theme.palette.background.paper,
          },
          '.skip-link:focus': { left: 8, top: 8 },
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': {
              animationDuration: '0.01ms !important',
              animationIterationCount: '1 !important',
              transitionDuration: '0.01ms !important',
              scrollBehavior: 'auto !important',
            },
          },
          '@media print': {
            'body, .MuiPaper-root, .MuiAppBar-root': {
              background: '#ffffff !important',
              color: '#111111 !important',
            },
            '.no-print': { display: 'none !important' },
          },
        }}
      />
      {children}
    </MuiThemeProvider>
  );
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeModeProvider>
      <ThemedApp>{children}</ThemedApp>
    </ThemeModeProvider>
  );
}
