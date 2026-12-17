import {
  Alert,
  Box,
  Button,
  Divider,
  FormControl,
  FormControlLabel,
  FormLabel,
  Paper,
  Radio,
  RadioGroup,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '@/shared/api/http';
import type { PreferenceResponse, ThemeMode } from '@/shared/api/types';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { useThemeMode } from '@/shared/theme/ThemeModeContext';
import { useAuth } from '@/features/auth/AuthContext';

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string; description: string }> = [
  { value: 'SYSTEM', label: 'System', description: 'Match your device appearance.' },
  { value: 'LIGHT', label: 'Light', description: 'Use a light background.' },
  { value: 'DARK', label: 'Dark', description: 'Use a dark background.' },
];

export function AccountPage() {
  const { user } = useAuth();
  const { mode, setMode } = useThemeMode();
  const queryClient = useQueryClient();
  const [snack, setSnack] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });
  const [accent, setAccent] = useState('');

  const preferencesQuery = useQuery<PreferenceResponse>({
    queryKey: ['me-preferences'],
    queryFn: async () => {
      const { data } = await api.get<PreferenceResponse>('/me/preferences');
      return data;
    },
  });

  useEffect(() => {
    if (preferencesQuery.data) {
      setAccent(preferencesQuery.data.accent ?? '');
      // Keep theme context in sync with server preference when loaded.
      setMode(preferencesQuery.data.theme);
    }
  }, [preferencesQuery.data, setMode]);

  const updateMutation = useMutation({
    mutationFn: async (next: { theme: ThemeMode; accent?: string }) => {
      const payload = {
        theme: next.theme,
        ...(next.accent?.trim() ? { accent: next.accent.trim() } : {}),
      };
      const { data } = await api.put<PreferenceResponse>('/me/preferences', payload);
      return data;
    },
    onSuccess: async (data) => {
      setMode(data.theme);
      setAccent(data.accent ?? '');
      await queryClient.invalidateQueries({ queryKey: ['me-preferences'] });
      setSnack({ open: true, message: 'Preferences saved.', severity: 'success' });
    },
    onError: () => {
      setSnack({ open: true, message: 'Could not save preferences. Please try again.', severity: 'error' });
    },
  });

  const handleThemeChange = (nextMode: ThemeMode) => {
    const previous = mode;
    setMode(nextMode); // optimistic UI for immediate feedback
    updateMutation.mutate(
      { theme: nextMode, accent: accent.trim() || undefined },
      {
        onError: () => {
          setMode(previous);
        },
      },
    );
  };

  const handleAccentSave = () => {
    updateMutation.mutate({ theme: mode, accent: accent.trim() || undefined });
  };

  return (
    <Box component="section" aria-labelledby="account-heading">
      <PageHeader
        title="Account"
        subtitle="Manage your profile details and appearance preferences."
      />

      <Stack spacing={2} sx={{ mt: 2 }}>
        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" component="h2" gutterBottom>
            Profile
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Stack spacing={2}>
            <TextField
              label="Name"
              value={user?.name ?? ''}
              fullWidth
              InputProps={{ readOnly: true }}
              helperText="Name is managed by your account profile."
            />
            <TextField
              label="Email"
              value={user?.email ?? ''}
              fullWidth
              InputProps={{ readOnly: true }}
              helperText="We'll use this email for order and support updates."
            />
            <TextField
              label="Role"
              value={user?.role ?? 'Customer'}
              fullWidth
              InputProps={{ readOnly: true }}
            />
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" component="h2" gutterBottom>
            Appearance
          </Typography>
          <Divider sx={{ mb: 2 }} />

          <QueryBoundary
            isLoading={preferencesQuery.isLoading}
            error={preferencesQuery.error}
            isEmpty={false}
            onRetry={() => {
              void preferencesQuery.refetch();
            }}
          >
            <Stack spacing={3}>
              <FormControl>
                <FormLabel id="theme-mode-label">Theme mode</FormLabel>
                <RadioGroup
                  aria-labelledby="theme-mode-label"
                  name="theme-mode"
                  value={mode}
                  onChange={(event) => handleThemeChange(event.target.value as ThemeMode)}
                >
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                    {THEME_OPTIONS.map((option) => (
                      <Paper
                        key={option.value}
                        variant="outlined"
                        sx={{
                          px: 2,
                          py: 1,
                          flex: 1,
                          borderColor: mode === option.value ? 'primary.main' : 'divider',
                          bgcolor: mode === option.value ? 'action.selected' : 'background.paper',
                        }}
                      >
                        <FormControlLabel
                          value={option.value}
                          control={<Radio />}
                          label={
                            <Box>
                              <Typography variant="body1">{option.label}</Typography>
                              <Typography variant="caption" color="text.secondary">
                                {option.description}
                              </Typography>
                            </Box>
                          }
                          sx={{ m: 0, width: '100%', alignItems: 'flex-start' }}
                        />
                      </Paper>
                    ))}
                  </Stack>
                </RadioGroup>
              </FormControl>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'flex-start' }}>
                <TextField
                  label="Accent color (optional)"
                  value={accent}
                  onChange={(event) => setAccent(event.target.value)}
                  helperText="Optional accent identifier supported by the server (e.g. blue, teal)."
                  fullWidth
                  inputProps={{ 'aria-label': 'Accent color preference' }}
                />
                <Button
                  variant="contained"
                  onClick={handleAccentSave}
                  disabled={updateMutation.isPending}
                  sx={{ minWidth: { sm: 160 }, mt: { sm: 1 } }}
                >
                  {updateMutation.isPending ? 'Saving…' : 'Save accent'}
                </Button>
              </Stack>

              <Typography variant="body2" color="text.secondary" role="status" aria-live="polite">
                Current mode: <strong>{mode}</strong>
                {updateMutation.isPending ? ' (saving...)' : ''}
              </Typography>
            </Stack>
          </QueryBoundary>
        </Paper>
      </Stack>

      <Snackbar
        open={snack.open}
        autoHideDuration={3500}
        onClose={() => setSnack((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snack.severity}
          variant="filled"
          onClose={() => setSnack((prev) => ({ ...prev, open: false }))}
          sx={{ width: '100%' }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default AccountPage;
