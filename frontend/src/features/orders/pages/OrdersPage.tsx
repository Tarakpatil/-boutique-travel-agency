import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';
import { api } from '@/shared/api/http';
import type { OrderSummary } from '@/shared/api/types';
import { DateText } from '@/shared/components/DateText';
import { Money } from '@/shared/components/Money';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { StatusChip } from '@/shared/components/StatusChip';

export function OrdersPage() {
  const query = useQuery({
    queryKey: ['orders'],
    queryFn: () => api.get<OrderSummary[]>('/orders').then((response) => response.data),
  });

  return (
    <Stack spacing={3}>
      <PageHeader title="My orders" subtitle="Track bookings, payments, invoices and refunds." />
      <QueryBoundary
        isPending={query.isPending}
        isError={query.isError}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={query.data?.length === 0}
        emptyTitle="No orders yet"
        emptyDescription="When you place a booking it will appear here with its payment status."
        emptyAction={
          <Button component={RouterLink} to="/tours" variant="contained">
            Browse tours
          </Button>
        }
      >
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
          {query.data?.map((order) => (
            <Card key={order.id} variant="outlined">
              <CardContent>
                <Stack direction="row" justifyContent="space-between" spacing={1} flexWrap="wrap">
                  <Typography variant="h6" component="h2">
                    {order.orderNumber}
                  </Typography>
                  <StatusChip status={order.status} />
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  <DateText value={order.createdAt} withTime /> · {order.itemCount} booking{order.itemCount === 1 ? '' : 's'}
                </Typography>
                <Stack direction="row" justifyContent="space-between" sx={{ my: 2 }}>
                  <Typography variant="body2">Total</Typography>
                  <Money fontWeight={600}>{order.grandTotal}</Money>
                </Stack>
                <Button component={RouterLink} to={`/orders/${order.id}`} variant="contained" size="small">
                  View order
                </Button>
              </CardContent>
            </Card>
          ))}
        </Box>
      </QueryBoundary>
      {query.isError ? (
        <Alert severity="info">
          If your session expired, sign in again to see your orders.
        </Alert>
      ) : null}
    </Stack>
  );
}
