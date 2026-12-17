import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Pagination from '@mui/material/Pagination';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { listTours } from '@/features/tours/api';
import { EmptyState } from '@/shared/components/EmptyState';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';

const SORTS = [
  { value: 'title,asc', label: 'Title (A–Z)' },
  { value: 'durationDays,asc', label: 'Shortest first' },
  { value: 'durationDays,desc', label: 'Longest first' },
];

export function TourListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(0, Number(searchParams.get('page') ?? '0') || 0);
  const sort = searchParams.get('sort') ?? 'title,asc';
  const [search, setSearch] = useState('');
  const [destination, setDestination] = useState('');

  const query = useQuery({
    queryKey: ['tours', { page, size: 12, sort }],
    queryFn: () => listTours({ page, size: 12, sort }),
  });

  const destinations = useMemo(
    () => Array.from(new Set(query.data?.content.map((tour) => tour.destination) ?? [])).sort(),
    [query.data],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (query.data?.content ?? []).filter((tour) => {
      const matchesTerm =
        !term ||
        tour.title.toLowerCase().includes(term) ||
        tour.destination.toLowerCase().includes(term) ||
        (tour.summary ?? '').toLowerCase().includes(term);
      return matchesTerm && (!destination || tour.destination === destination);
    });
  }, [query.data, search, destination]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearch('');
    setDestination('');
  };

  return (
    <Stack spacing={3}>
      <PageHeader title="Browse tours" subtitle="Handpicked small-group itineraries across India." />

      <Box
        component="form"
        role="search"
        onSubmit={(event) => event.preventDefault()}
        sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr 1fr' } }}
      >
        <TextField
          id="tour-search"
          type="search"
          label="Search tours"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <FormControl fullWidth>
          <InputLabel id="destination-label">Destination</InputLabel>
          <Select
            labelId="destination-label"
            id="destination"
            value={destination}
            label="Destination"
            onChange={(event) => setDestination(event.target.value)}
          >
            <MenuItem value="">All destinations</MenuItem>
            {destinations.map((item) => (
              <MenuItem key={item} value={item}>
                {item}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl fullWidth>
          <InputLabel id="sort-label">Sort by</InputLabel>
          <Select
            labelId="sort-label"
            id="sort"
            value={sort}
            label="Sort by"
            onChange={(event) => updateParam('sort', event.target.value)}
          >
            {SORTS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      <QueryBoundary
        isPending={query.isPending}
        isError={query.isError}
        error={query.error}
        refetch={() => void query.refetch()}
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No tours found"
            description="Try a different search or destination."
            action={
              <Button onClick={clearFilters} variant="contained">
                Clear filters
              </Button>
            }
          />
        ) : (
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
            {filtered.map((tour) => (
              <Card key={tour.id} variant="outlined" sx={{ display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flex: 1 }}>
                  <Typography variant="h5" component="h2" gutterBottom>
                    {tour.title}
                  </Typography>
                  <Typography variant="subtitle2" color="primary.main" gutterBottom>
                    {tour.destination} · {tour.durationDays} days
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {tour.summary}
                  </Typography>
                </CardContent>
                <CardContent>
                  <Button component={RouterLink} to={`/tours/${tour.code}`} variant="contained">
                    View departures
                  </Button>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}
      </QueryBoundary>

      {query.data && query.data.totalPages > 1 ? (
        <Pagination
          count={query.data.totalPages}
          page={page + 1}
          onChange={(_event, nextPage) => updateParam('page', String(nextPage - 1))}
          aria-label="Tour pages"
          sx={{ alignSelf: 'center' }}
        />
      ) : null}
    </Stack>
  );
}
