import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DeleteIcon from '@mui/icons-material/Delete';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';
import { getCart, removeCartItem, updateCartItem } from '@/features/cart/api';
import { toApiProblemError } from '@/shared/api/errors';
import type { CartResponse } from '@/shared/api/types';
import { DateText } from '@/shared/components/DateText';
import { Money } from '@/shared/components/Money';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';

const CART_KEY = ['cart'];

export function CartPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: CART_KEY, queryFn: getCart });

  const update = useMutation({
    mutationFn: ({ itemId, seats }: { itemId: number; seats: number }) => updateCartItem(itemId, seats),
    onMutate: async ({ itemId, seats }) => {
      await queryClient.cancelQueries({ queryKey: CART_KEY });
      const previous = queryClient.getQueryData<CartResponse>(CART_KEY);
      if (previous) {
        queryClient.setQueryData<CartResponse>(CART_KEY, {
          ...previous,
          items: previous.items.map((item) => (item.id === itemId ? { ...item, seats } : item)),
        });
      }
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(CART_KEY, context.previous);
      queryClient.invalidateQueries({ queryKey: CART_KEY }).catch(() => undefined);
      return toApiProblemError(error).message;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: CART_KEY });
    },
  });

  const remove = useMutation({
    mutationFn: (itemId: number) => removeCartItem(itemId),
    onSuccess: (cart) => queryClient.setQueryData(CART_KEY, cart),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: CART_KEY });
    },
  });

  const mutationError = [update.error, remove.error].find(Boolean);

  return (
    <Stack spacing={3}>
      <PageHeader title="Your cart" subtitle="Review seats and taxes before checkout." />
      <QueryBoundary
        isPending={query.isPending}
        isError={query.isError}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={query.data?.items.length === 0}
        emptyTitle="Your cart is empty"
        emptyDescription="Browse the upcoming departures and add seats to get started."
        emptyAction={
          <Button component={RouterLink} to="/tours" variant="contained">
            Browse tours
          </Button>
        }
      >
        {mutationError ? (
          <Alert severity="error" role="alert">
            {toApiProblemError(mutationError).message}
          </Alert>
        ) : null}
        {query.data?.warnings.map((warning) => (
          <Alert key={warning} severity="warning" role="status">
            {warning}
          </Alert>
        ))}
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 2fr) minmax(260px, 1fr)' } }}>
          <Stack spacing={2}>
            {query.data?.items.map((item) => (
              <Card key={item.id} variant="outlined">
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" spacing={1}>
                    <Box>
                      <Typography variant="h6" component="h2">
                        {item.tourTitle}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {item.destination} · <DateText value={item.departureDate} />
                      </Typography>
                    </Box>
                    <IconButton
                      aria-label={`Remove ${item.tourTitle} from cart`}
                      color="error"
                      onClick={() => remove.mutate(item.id)}
                      disabled={remove.isPending}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Stack>
                  <Box
                    sx={{
                      display: 'grid',
                      gap: 1.5,
                      gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                      mt: 2,
                    }}
                  >
                    <TextField
                      id={`cart-seats-${item.id}`}
                      label="Seats"
                      type="number"
                      value={item.seats}
                      inputProps={{ min: 1, max: Math.max(1, item.seatsAvailable) }}
                      onChange={(event) =>
                        update.mutate({ itemId: item.id, seats: Math.max(1, Number(event.target.value) || 1) })
                      }
                    />
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Per seat
                      </Typography>
                      <Money variant="h6">{item.currentPrice}</Money>
                      {item.priceChanged ? (
                        <Typography variant="caption" color="error.main">
                          Price changed since added
                        </Typography>
                      ) : null}
                    </Box>
                  </Box>
                  <Stack direction="row" justifyContent="space-between" sx={{ mt: 2 }}>
                    <Typography variant="body2">Line total (incl. GST)</Typography>
                    <Money fontWeight={600}>{item.lineTotal}</Money>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
          <Card variant="outlined" sx={{ alignSelf: 'start', p: 2 }}>
            <Typography variant="h6" component="h2" gutterBottom>
              Summary
            </Typography>
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2">Subtotal</Typography>
                <Money variant="body2">{query.data?.subtotal}</Money>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2">CGST + SGST / IGST</Typography>
                <Money variant="body2">
                  {String(Number(query.data?.cgstTotal ?? 0) + Number(query.data?.sgstTotal ?? 0) + Number(query.data?.igstTotal ?? 0))}
                </Money>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="h6">Total</Typography>
                <Money variant="h6" fontWeight={700}>
                  {query.data?.grandTotal}
                </Money>
              </Stack>
              <Button component={RouterLink} to="/checkout" variant="contained" size="large" disabled={!query.data?.items.length}>
                Continue to checkout
              </Button>
            </Stack>
          </Card>
        </Box>
      </QueryBoundary>
    </Stack>
  );
}
