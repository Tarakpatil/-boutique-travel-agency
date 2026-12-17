import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink, useLocation, useParams } from 'react-router-dom';
import { api } from '@/shared/api/http';
import type { InvoiceResponse, OrderDetail } from '@/shared/api/types';
import { DateText } from '@/shared/components/DateText';
import { HelpLink } from '@/shared/components/HelpLink';
import { Money } from '@/shared/components/Money';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { StatusChip } from '@/shared/components/StatusChip';

interface LocationState {
  paymentComplete?: boolean;
}

export function OrderDetailPage() {
  const { orderId = '' } = useParams();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;

  const query = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => api.get<OrderDetail>(`/orders/${orderId}`).then((response) => response.data),
  });

  const invoiceQuery = useQuery({
    queryKey: ['order-invoice', orderId],
    queryFn: () => api.get<InvoiceResponse>(`/orders/${orderId}/invoice`).then((response) => response.data),
    enabled: Boolean(query.data?.invoiceId) && query.data?.status !== 'PENDING_PAYMENT',
    retry: false,
  });

  return (
    <Stack spacing={3}>
      <QueryBoundary
        isPending={query.isPending}
        isError={query.isError}
        error={query.error}
        refetch={() => void query.refetch()}
      >
        {query.data ? (
          <>
            <PageHeader
              title={`Order ${query.data.orderNumber}`}
              subtitle={`Placed ${new Intl.DateTimeFormat(undefined, {
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(new Date(query.data.createdAt))}`}
              action={<StatusChip status={query.data.status} size="medium" />}
            />
            {state.paymentComplete ? (
              <Alert severity="success" role="status">
                Payment confirmed. Your invoice is ready.
              </Alert>
            ) : null}

            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" component="h2" gutterBottom>
                  Status timeline
                </Typography>
                <Box component="ol" sx={{ listStyle: 'none', p: 0, m: 0 }} aria-label="Order status timeline">
                  {query.data.history.map((entry, index) => (
                    <Box
                      component="li"
                      key={`${entry.toStatus}-${entry.createdAt}-${index}`}
                      sx={{ borderLeft: 3, borderColor: 'primary.main', pl: 2, mb: 2 }}
                    >
                      <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center">
                        {entry.fromStatus ? (
                          <>
                            <Typography variant="body2" color="text.secondary">
                              {entry.fromStatus} →
                            </Typography>
                          </>
                        ) : null}
                        <StatusChip status={entry.toStatus} />
                        <DateText value={entry.createdAt} withTime variant="body2" color="text.secondary" />
                      </Stack>
                      {entry.note ? (
                        <Typography variant="body2" sx={{ mt: 0.5 }}>
                          {entry.note}
                        </Typography>
                      ) : null}
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" component="h2" gutterBottom>
                  Bookings
                </Typography>
                {query.data.items.map((item) => (
                  <Stack
                    key={item.id}
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    spacing={1}
                    sx={{ py: 1, borderBottom: 1, borderColor: 'divider' }}
                  >
                    <Box>
                      <Typography variant="subtitle1">{item.tourTitle}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {item.departureDate} · {item.seats} seat(s) × <Money component="span">{item.unitPrice}</Money>
                      </Typography>
                    </Box>
                    <Money fontWeight={600}>{item.lineTotal}</Money>
                  </Stack>
                ))}
                <Stack direction="row" justifyContent="space-between" sx={{ pt: 2 }}>
                  <Typography variant="h6">Grand total</Typography>
                  <Money variant="h6" fontWeight={700}>
                    {query.data.grandTotal}
                  </Money>
                </Stack>
              </CardContent>
            </Card>

            <Stack direction="row" spacing={1} flexWrap="wrap">
              {query.data.invoiceId ? (
                <Button component={RouterLink} to={`/invoices/${query.data.invoiceId}`} variant="contained">
                  View invoice
                </Button>
              ) : null}
              {query.data.status === 'CONFIRMED' || query.data.status === 'COMPLETED' ? (
                <Button component={RouterLink} to={`/refunds/new?orderId=${query.data.id}`} variant="outlined">
                  Request refund
                </Button>
              ) : null}
              <HelpLink orderId={query.data.id} category="BOOKING" />
            </Stack>

            {invoiceQuery.data?.creditNotes.length ? (
              <Alert severity="success" role="status">
                Credit note {invoiceQuery.data.creditNotes[0]?.creditNoteNumber} has been issued for this order.{' '}
                <Button component={RouterLink} to={`/invoices/${invoiceQuery.data.id}`} size="small">
                  View details
                </Button>
              </Alert>
            ) : null}
          </>
        ) : null}
      </QueryBoundary>
    </Stack>
  );
}
