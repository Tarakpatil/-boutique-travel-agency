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
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { api } from '@/shared/api/http';
import { toApiProblemError } from '@/shared/api/errors';
import type { OrderDetail, RefundResponse } from '@/shared/api/types';
import { HelpLink } from '@/shared/components/HelpLink';
import { Money } from '@/shared/components/Money';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { refundSchema, type RefundFormValues } from '@/features/refunds/schemas';

export function NewRefundPage() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId') ?? '';
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<RefundResponse | null>(null);
  const [pending, setPending] = useState(false);

  const orderQuery = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => api.get<OrderDetail>(`/orders/${orderId}`).then((response) => response.data),
    enabled: Boolean(orderId),
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RefundFormValues>({
    resolver: zodResolver(refundSchema),
    defaultValues: { amount: 0, reason: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setPending(true);
    setFormError(null);
    try {
      const response = await api.post<RefundResponse>('/refunds', {
        orderId: Number(orderId),
        amount: values.amount,
        reason: values.reason,
      });
      setSubmitted(response.data);
    } catch (error) {
      setFormError(toApiProblemError(error).message);
    } finally {
      setPending(false);
    }
  });

  if (submitted) {
    return (
      <Stack spacing={2}>
        <PageHeader title="Refund requested" subtitle="An administrator will review your request." />
        <Alert severity="success" role="status">
          Refund request #{submitted.id} was submitted for <Money component="span">{submitted.amount}</Money>. A credit note will appear on the invoice after approval.
        </Alert>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Button component={RouterLink} to={`/orders/${orderId}`} variant="contained">
            Back to order
          </Button>
          <HelpLink orderId={Number(orderId)} category="REFUND" />
        </Stack>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeader title="Request a refund" subtitle="Tell us how much to refund and why." />
      <QueryBoundary
        isPending={orderQuery.isPending}
        isError={orderQuery.isError}
        error={orderQuery.error}
        refetch={() => void orderQuery.refetch()}
      >
        <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 2fr) minmax(260px, 1fr)' } }}>
          <Paper component="form" onSubmit={onSubmit} sx={{ p: 3 }} noValidate>
            <Stack spacing={2.5}>
              {formError ? (
                <Alert severity="error" role="alert">
                  {formError}
                </Alert>
              ) : null}
              <TextField
                id="refund-amount"
                label="Refund amount"
                type="number"
                inputProps={{ min: '0.01', step: '0.01', max: orderQuery.data?.grandTotal }}
                error={Boolean(errors.amount)}
                helperText={errors.amount?.message ?? 'Enter an amount up to the order total.'}
                aria-invalid={Boolean(errors.amount)}
                {...register('amount')}
              />
              <TextField
                id="refund-reason"
                label="Reason"
                multiline
                minRows={3}
                error={Boolean(errors.reason)}
                helperText={errors.reason?.message ?? `${0}/500 characters`}
                aria-invalid={Boolean(errors.reason)}
                {...register('reason')}
              />
              <Button type="submit" variant="contained" size="large" disabled={pending || !orderId}>
                {pending ? 'Submitting…' : 'Submit refund request'}
              </Button>
            </Stack>
          </Paper>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" component="h2" gutterBottom>
              Order
            </Typography>
            <Typography variant="body2">{orderQuery.data?.orderNumber}</Typography>
            <Stack direction="row" justifyContent="space-between" sx={{ mt: 2 }}>
              <Typography variant="body2">Order total</Typography>
              <Money fontWeight={600}>{orderQuery.data?.grandTotal}</Money>
            </Stack>
            <HelpLink orderId={Number(orderId)} category="REFUND" />
          </Paper>
        </Box>
      </QueryBoundary>
    </Stack>
  );
}
