import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { loginSchema, type LoginFormValues } from '@/features/auth/schemas';
import { PageHeader } from '@/shared/components/PageHeader';
import { toApiProblemError } from '@/shared/api/errors';

interface LocationState {
  returnTo?: string;
  sessionExpired?: boolean;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;
  const [formError, setFormError] = useState<string | null>(
    state.sessionExpired ? 'Your session expired. Please sign in again.' : null,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await login(values.email.trim(), values.password);
      navigate(state.returnTo || '/tours', { replace: true });
    } catch (error) {
      setFormError(toApiProblemError(error).message);
    }
  });

  return (
    <Box component="section" sx={{ maxWidth: 520, mx: 'auto' }}>
      <PageHeader title="Sign in" subtitle="Welcome back to your next small-group journey." />
      <Paper component="form" onSubmit={onSubmit} sx={{ p: 3 }} noValidate>
        <Stack spacing={2.5}>
          {formError ? (
            <Alert severity="error" role="alert">
              {formError}
            </Alert>
          ) : null}
          <TextField
            id="email"
            label="Email address"
            type="email"
            autoComplete="email"
            required
            error={Boolean(errors.email)}
            helperText={errors.email?.message}
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
          <TextField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            error={Boolean(errors.password)}
            helperText={errors.password?.message}
            aria-invalid={Boolean(errors.password)}
            {...register('password')}
          />
          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
          <Typography variant="body2">
            New here? <RouterLink to="/register">Create an account</RouterLink>
          </Typography>
        </Stack>
      </Paper>
    </Box>
  );
}
