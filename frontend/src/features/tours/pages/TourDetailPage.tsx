import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { getTour } from '@/features/tours/api';
import { useAuth } from '@/features/auth/AuthContext';
import { api } from '@/shared/api/http';
import { toApiProblemError } from '@/shared/api/errors';
import { DateText } from '@/shared/components/DateText';
import { HelpLink } from '@/shared/components/HelpLink';
/* Money not used */
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { StatusChip } from '@/shared/components/StatusChip';
import { formatMoney, formatPercent } from '@/shared/utils/format';
import type { CartResponse } from '@/shared/api/types';

interface AddSeatsVariables {
  departureId: number;
  seats: number;
}

export function TourDetailPage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { status } = useAuth();
  const [seats, setSeats] = useState<Record<number, number>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['tour', code],
    queryFn: () => getTour(code),
  });

  const addToCart = useMutation({
    mutationFn: ({ departureId, seats: count }: AddSeatsVariables) =>
      api.post<CartResponse>('/cart/items', { departureId, seats: count }).then((response) => response.data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cart'] });
      setNotice('Seats added to your cart.');
      navigate('/cart');
    },
    onError: async (error) => {
      const problem = toApiProblemError(error);
      setNotice(problem.message);
      if (problem.status === 409) await queryClient.invalidateQueries({ queryKey: ['tour', code] });
    },
  });

  const handleAdd = (departureId: number) => {
    setNotice(null);
    if (status !== 'authenticated') {
      navigate('/login', { state: { returnTo: `/tours/${code}` } });
      return;
    }
    addToCart.mutate({ departureId, seats: seats[departureId] ?? 1 });
  };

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
              title={query.data.title}
              subtitle={`${query.data.destination} Â· ${query.data.durationDays} days`}
              action={<StatusChip status={query.data.status} />}
            />
            <Typography variant="body1">{query.data.description ?? query.data.summary}</Typography>

            {query.data.inclusions ? (
              <Box component="section" aria-labelledby="inclusions-heading">
                <Typography id="inclusions-heading" variant="h6" component="h2" gutterBottom>
                  Whatâ€™s included
                </Typography>
                <Typography variant="body2">{query.data.inclusions}</Typography>
              </Box>
            ) : null}

            <Box component="section" aria-labelledby="departures-heading">
              <Typography id="departures-heading" variant="h5" component="h2" gutterBottom>
                Upcoming departures
              </Typography>
              {notice ? (
                <Alert severity={notice.includes('added') ? 'success' : 'warning'} role="status" sx={{ mb: 2 }}>
                  {notice}
                </Alert>
              ) : null}
              {query.data.departures.length === 0 ? (
                <Alert severity="info" role="status">
                  No upcoming departures for this itinerary.
                </Alert>
              ) : (
                <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
                  {query.data.departures.map((departure) => {
                    const selected = seats[departure.id] ?? 1;
                    return (
                      <Card key={departure.id} variant="outlined">
                        <CardContent>
                          <Stack direction="row" justifyContent="space-between" spacing={1} flexWrap="wrap">
                            <Typography variant="h6" component="h3">
                              <DateText value={departure.departureDate} /> â€“ <DateText value={departure.returnDate} />
                            </Typography>
                            <StatusChip status={departure.status} />
                          </Stack>
                          <Typography variant="h5" sx={{ my: 1.5 }}>
                            {formatMoney(departure.pricePerSeat)} <Typography component="span" variant="body2">per seat</Typography>
                          </Typography>
                          <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 2 }}>
                            <Chip size="small" label={`${departure.seatsAvailable} seats left`} />
                            <Chip size="small" label={`GST ${formatMoney(departure.gstRate)}%`} />
                            <Chip size="small" label={departure.taxRateCode} />
                          </Stack>
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                            <TextField
                              id={`seats-${departure.id}`}
                              label="Seats"
                              type="number"
                              size="small"
                              value={selected}
                              inputProps={{ min: 1, max: Math.max(1, departure.seatsAvailable) }}
                              onChange={(event) =>
                                setSeats((current) => ({
                                  ...current,
                                  [departure.id]: Math.max(1, Number(event.target.value) || 1),
                                }))
                              }
                              sx={{ width: { xs: '100%', sm: 120 } }}
                            />
                            <Button
                              variant="contained"
                              onClick={() => handleAdd(departure.id)}
                              disabled={departure.soldOut || departure.seatsAvailable < selected || addToCart.isPending}
                              aria-label={`Add ${selected} seats to cart for ${departure.departureDate}`}
                            >
                              {departure.soldOut
                                ? 'Sold out'
                                : addToCart.isPending
                                  ? 'Addingâ€¦'
                                  : 'Add to cart'}
                            </Button>
                            <HelpLink category="BOOKING" />
                          </Stack>
                        </CardContent>
                      </Card>
                    );
                  })}
                </Box>
              )}
            </Box>
          </>
        ) : null}
      </QueryBoundary>
    </Stack>
  );
}
