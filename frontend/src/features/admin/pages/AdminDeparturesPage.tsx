import {
  Box,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/shared/api/http';
import type { AdminDepartureRow } from '@/shared/api/types';
import { DateText } from '@/shared/components/DateText';
import { EmptyState } from '@/shared/components/EmptyState';
import { Money } from '@/shared/components/Money';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { StatusChip } from '@/shared/components/StatusChip';

export function AdminDeparturesPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const query = useQuery<AdminDepartureRow[]>({
    queryKey: ['admin-departures'],
    queryFn: async () => {
      const { data } = await api.get<AdminDepartureRow[]>('/admin/departures');
      return data;
    },
    refetchOnWindowFocus: true,
  });

  const rows = query.data ?? [];

  return (
    <Box component="section" aria-labelledby="admin-departures-heading">
      <PageHeader
        title="Departures"
        subtitle="Monitor scheduled departures and remaining seat inventory."
      />

      <Box sx={{ mt: 2 }}>
        <QueryBoundary
          isLoading={query.isLoading}
          error={query.error}
          isEmpty={!query.isLoading && !query.error && rows.length === 0}
          empty={<EmptyState title="No departures found" description="There are no departure records to display right now." />}
          onRetry={() => {
            void query.refetch();
          }}
        >
          {isMobile ? (
            <Stack spacing={2}>
              {rows.map((row) => (
                <Paper key={row.id} variant="outlined" sx={{ p: 2 }}>
                  <Stack spacing={1}>
                    <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="flex-start">
                      <Box>
                        <Typography variant="subtitle1" component="h2">
                          {row.tourTitle}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {row.tourCode} · #{row.id}
                        </Typography>
                      </Box>
                      <StatusChip status={row.status} />
                    </Stack>
                    <Typography variant="body2">
                      <strong>Departure:</strong> <DateText value={row.departureDate} />
                    </Typography>
                    <Typography variant="body2">
                      <strong>Return:</strong> <DateText value={row.returnDate} />
                    </Typography>
                    <Typography variant="body2">
                      <strong>Seats:</strong> {row.seatsAvailable} of {row.capacity}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Price:</strong> <Money component="span">{row.pricePerSeat}</Money> · Tax {row.taxRateCode}
                    </Typography>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          ) : (
            <TableContainer component={Paper} variant="outlined" sx={{ maxWidth: '100%', overflowX: 'auto' }}>
              <Table aria-label="Departures table" sx={{ minWidth: 760 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>Tour</TableCell>
                    <TableCell>Departure</TableCell>
                    <TableCell>Return</TableCell>
                    <TableCell align="right">Capacity</TableCell>
                    <TableCell align="right">Available</TableCell>
                    <TableCell align="right">Price</TableCell>
                    <TableCell>Tax</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id} hover>
                      <TableCell>
                        {row.tourTitle}
                        <Typography variant="caption" display="block">
                          {row.tourCode}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <DateText value={row.departureDate} />
                      </TableCell>
                      <TableCell>
                        <DateText value={row.returnDate} />
                      </TableCell>
                      <TableCell align="right">{row.capacity}</TableCell>
                      <TableCell align="right">{row.seatsAvailable}</TableCell>
                      <TableCell align="right">
                        <Money>{row.pricePerSeat}</Money>
                      </TableCell>
                      <TableCell>{row.taxRateCode}</TableCell>
                      <TableCell>
                        <StatusChip status={row.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </QueryBoundary>
      </Box>

      {query.isFetching && !query.isLoading ? (
        <Typography role="status" aria-live="polite" variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Refreshing departures…
        </Typography>
      ) : null}
    </Box>
  );
}

export default AdminDeparturesPage;
