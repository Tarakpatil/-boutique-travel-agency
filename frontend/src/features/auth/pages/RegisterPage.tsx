import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { registerSchema, type RegisterFormValues } from '@/features/auth/schemas';
import { PageHeader } from '@/shared/components/PageHeader';
import { toApiProblemError } from '@/shared/api/errors';
import { applyProblemFieldErrors } from '@/shared/utils/formErrors';

interface LocationState {
  returnTo?: string;
}

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      phone: '',
      gstin: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      stateCode: '',
      postalCode: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const { confirmPassword, ...payload } = values;
    void confirmPassword;
    try {
      await registerUser(payload);
      navigate(state.returnTo || '/tours', { replace: true });
    } catch (error) {
      const problem = toApiProblemError(error);
      if (!applyProblemFieldErrors<RegisterFormValues>(error, setError)) setFormError(problem.message);
    }
  });

  const field = (name: keyof RegisterFormValues) => ({
    error: Boolean(errors[name]),
    helperText: errors[name]?.message,
    'aria-invalid': Boolean(errors[name]),
    ...register(name),
  });

  return (
    <Box component="section" sx={{ maxWidth: 760, mx: 'auto' }}>
      <PageHeader title="Create your account" subtitle="Save carts, invoices and support conversations in one place." />
      <Paper component="form" onSubmit={onSubmit} sx={{ p: 3 }} noValidate>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
            gap: 2.5,
          }}
        >
          {formError ? (
            <Alert severity="error" role="alert" sx={{ gridColumn: '1 / -1' }}>
              {formError}
            </Alert>
          ) : null}
          <TextField id="fullName" label="Full name" autoComplete="name" required {...field('fullName')} />
          <TextField id="email" label="Email address" type="email" autoComplete="email" required {...field('email')} />
          <TextField
            id="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            {...field('password')}
          />
          <TextField
            id="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
            {...field('confirmPassword')}
          />
          <TextField id="phone" label="Phone" autoComplete="tel" {...field('phone')} />
          <TextField id="gstin" label="GSTIN (optional)" {...field('gstin')} />
          <TextField id="addressLine1" label="Address line 1" autoComplete="address-line1" required {...field('addressLine1')} />
          <TextField id="addressLine2" label="Address line 2" autoComplete="address-line2" {...field('addressLine2')} />
          <TextField id="city" label="City" autoComplete="address-level2" required {...field('city')} />
          <TextField id="stateCode" label="State code" required {...field('stateCode')} />
          <TextField id="postalCode" label="Postal code" autoComplete="postal-code" required {...field('postalCode')} />
          <Button type="submit" variant="contained" size="large" disabled={isSubmitting} sx={{ gridColumn: '1 / -1' }}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </Button>
          <Typography variant="body2" sx={{ gridColumn: '1 / -1' }}>
            Already registered? <RouterLink to="/login">Sign in</RouterLink>
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
}
