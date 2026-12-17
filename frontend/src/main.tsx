import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from '@/app/AppRoutes';
import { AuthProvider } from '@/features/auth/AuthContext';
import { IdleTimeoutWarning } from '@/features/auth/IdleTimeoutWarning';
import { AppThemeProvider } from '@/shared/theme/AppThemeProvider';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 15_000, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
});

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element was not found');

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AppThemeProvider>
          <AuthProvider>
            <IdleTimeoutWarning />
            <AppRoutes />
          </AuthProvider>
        </AppThemeProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>,
);
