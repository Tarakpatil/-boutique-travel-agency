import { useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
/* CardContent not used */
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Path } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getCart } from '@/features/cart/api';
import { useAuth } from '@/features/auth/AuthContext';
import type { CheckoutFormValues } from '../schemas';
import { checkoutSchema } from '../schemas';
import { api, newIdempotencyKey } from '@/shared/api/http';
import { toApiProblemError } from '@/shared/api/errors';
import type { OrderDetail } from '@/shared/api/types';
import { Money } from '@/shared/components/Money';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { applyProblemFieldErrors } from '@/shared/utils/formErrors';

export function CheckoutPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const idempotencyKey = useRef(newIdempotencyKey());
  const [formError, setFormError] = useState<string | null>(null);
  const [staleCart, setStaleCart] = useState(false);
  const [pending, setPending] = useState(false);

  const cartQuery = useQuery({ queryKey: ['cart'], queryFn: getCart });

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      gstin: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      stateCode: '',
      postalCode: '',
    },
  });

  useEffect(() => {
    if (!user || !cartQuery.data) return;
    setValue('fullName', user.fullName);
    setValue('gstin', user.gstin ?? '');
    setValue('stateCode', user.stateCode ?? cartQuery.data.placeOfSupplyStateCode ?? '');
  }, [user, cartQuery.data, setValue]);

  const onSubmit = handleSubmit(async (values) => {
    setPending(true);
    setFormError(null);
    setStaleCart(false);
    try {
      const order = await api.post<OrderDetail>('/checkout', values, {
        headers: { 'Idempotency-Key': idempotencyKey.current },
      });
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate(`/checkout/payment/${order.data.id}`, {
        replace: true,
        state: { orderNumber: order.data.orderNumber },
      });
    } catch (error) {
      const problem = toApiProblemError(error);
      if (problem.status === 409) {
        setStaleCart(true);
        await queryClient.invalidateQueries({ queryKey: ['cart'] });
      }
      if (!applyProblemFieldErrors<CheckoutFormValues>(error, setError)) setFormError(problem.message);
      idempotencyKey.current = newIdempotencyKey();
    } finally {
      setPending(false);
    }
  });

  const field = (name: Path<CheckoutFormValues>) => ({
    error: Boolean(errors[name]),
    helperText: errors[name]?.message,
    'aria-invalid': Boolean(errors[name]),
    ...register(name),
  });

  return (
    <Stack spacing={3}>
      <PageHeader title="Checkout" subtitle="Confirm billing details exactly as they should appear on your invoice." />
      <QueryBoundary
        isPending={cartQuery.isPending}
        isError={cartQuery.isError}
        error={cartQuery.error}
        refetch={() => void cartQuery.refetch()}
      >
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 2fr) minmax(260px, 1fr)' } }}>
          <Paper component="form" onSubmit={onSubmit} sx={{ p: 3 }} noValidate>
            <Stack spacing={2.5}>
              {formError ? (
                <Alert severity="error" role="alert">
                  {formError}
                </Alert>
              ) : null}
              {staleCart ? (
                <Alert
                  severity="warning"
                  role="alert"
                  action={
                    <Button color="inherit" size="small" onClick={() => void cartQuery.refetch()}>
                      Refresh cart
                    </Button>
                  }
                >
                  Seat availability changed. Review your refreshed cart before trying again.
                </Alert>
              ) : null}
              <Typography variant="h6" component="h2">
                Billing details
              </Typography>
              <TextField id="fullName" label="Full name" autoComplete="name" required {...field('fullName')} />
              <TextField id="phone" label="Phone" autoComplete="tel" {...field('phone')} />
              <TextField id="gstin" label="GSTIN (optional)" {...field('gstin')} />
              <TextField id="addressLine1" label="Address line 1" autoComplete="address-line1" required {...field('addressLine1')} />
              <TextField id="addressLine2" label="Address line 2" autoComplete="address-line2" {...field('addressLine2')} />
              <TextField id="city" label="City" autoComplete="address-level2" required {...field('city')} />
              <TextField id="stateCode" label="State code" required {...field('stateCode')} />
              <TextField id="postalCode" label="Postal code" autoComplete="postal-code" required {...field('postalCode')} />
              <Button type="submit" variant="contained" size="large" disabled={pending || !cartQuery.data?.items.length}>
                {pending ? 'Creating order…' : 'Continue to payment'}
              </Button>
            </Stack>
          </Paper>
          <Card variant="outlined" sx={{ alignSelf: 'start', p: 2 }}>
            <Typography variant="h6" component="h2" gutterBottom>
              Order summary
            </Typography>
            <Stack spacing={1}>
              {cartQuery.data?.items.map((item) => (
                <Stack key={item.id} direction="row" justifyContent="space-between" spacing={1}>
                  <Typography variant="body2">
                    {item.tourTitle} × {item.seats}
                  </Typography>
                  <Money variant="body2">{item.lineTotal}</Money>
                </Stack>
              ))}
              <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }} />
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="h6">Total</Typography>
                <Money variant="h6" fontWeight={700}>
                  {cartQuery.data?.grandTotal}
                </Money>
              </Stack>
              <Typography variant="caption" color="text.secondary">
                GST is calculated by the server and never recomputed in the browser.
              </Typography>
            </Stack>
          </Card>
        </Box>
      </QueryBoundary>
    </Stack>
  );
}
