import { useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { api, newIdempotencyKey } from '@/shared/api/http';
import { toApiProblemError } from '@/shared/api/errors';
import type { MockPaymentResponse, OrderDetail } from '@/shared/api/types';
import { HelpLink } from '@/shared/components/HelpLink';
import { Money } from '@/shared/components/Money';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { StatusChip } from '@/shared/components/StatusChip';

export function PaymentPage() {
  const { orderId = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const idempotencyKey = useRef(newIdempotencyKey());
  const [method, setMethod] = useState('CARD');
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const orderQuery = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => api.get<OrderDetail>(`/orders/${orderId}`).then((response) => response.data),
  });

  const pay = async () => {
    setPending(true);
    setNotice(null);
    try {
      await api.post<MockPaymentResponse>(
        '/payments/mock',
        { orderId: Number(orderId), method },
        { headers: { 'Idempotency-Key': idempotencyKey.current } },
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['order', orderId] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['cart'] }),
      ]);
      navigate(`/orders/${orderId}`, { replace: true, state: { paymentComplete: true } });
    } catch (error) {
      const problem = toApiProblemError(error);
      setNotice(problem.message);
      idempotencyKey.current = newIdempotencyKey();
      if (problem.status === 409) await orderQuery.refetch();
    } finally {
      setPending(false);
    }
  };

  return (
    <Stack spacing={3}>
      <PageHeader title="Payment" subtitle="This demo uses a secure mock payment provider." />
      <QueryBoundary
        isPending={orderQuery.isPending}
        isError={orderQuery.isError}
        error={orderQuery.error}
        refetch={() => void orderQuery.refetch()}
      >
        {orderQuery.data ? (
          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 2fr) minmax(260px, 1fr)' } }}>
            <Card variant="outlined">
              <CardContent>
                <Stack spacing={2.5}>
                  {notice ? (
                    <Alert severity="error" role="alert">
                      {notice}
                    </Alert>
                  ) : null}
                  <Stack direction="row" justifyContent="space-between" spacing={1} flexWrap="wrap">
                    <Typography variant="h6" component="h2">
                      Order {orderQuery.data.orderNumber}
                    </Typography>
                    <StatusChip status={orderQuery.data.status} />
                  </Stack>
                  <FormControl fullWidth>
                    <InputLabel id="payment-method-label">Payment method</InputLabel>
                    <Select
                      labelId="payment-method-label"
                      id="payment-method"
                      value={method}
                      label="Payment method"
                      onChange={(event) => setMethod(event.target.value)}
                    >
                      <MenuItem value="CARD">Card</MenuItem>
                      <MenuItem value="UPI">UPI</MenuItem>
                      <MenuItem value="NETBANKING">Net banking</MenuItem>
                    </Select>
                  </FormControl>
                  <Button variant="contained" size="large" onClick={pay} disabled={pending} aria-busy={pending}>
                    {pending ? 'Processing payment…' : `Pay ${orderQuery.data.currency} now`}
                  </Button>
                  <Typography variant="caption" color="text.secondary">
                    A fresh idempotency key is sent with this payment attempt.
                  </Typography>
                  <HelpLink orderId={orderQuery.data.id} category="PAYMENT" />
                </Stack>
              </CardContent>
            </Card>
            <Card variant="outlined" sx={{ alignSelf: 'start', p: 2 }}>
              <Typography variant="h6" component="h2" gutterBottom>
                Amount due
              </Typography>
              <Money variant="h4" fontWeight={700}>
                {orderQuery.data.grandTotal}
              </Money>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Includes GST computed by the server.
              </Typography>
            </Card>
          </Box>
        ) : null}
      </QueryBoundary>
    </Stack>
  );
}
