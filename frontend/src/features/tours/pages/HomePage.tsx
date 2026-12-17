import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardActions';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';
import { listTours } from '@/features/tours/api';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';

export function HomePage() {
  const query = useQuery({
    queryKey: ['tours', 'featured'],
    queryFn: () => listTours({ page: 0, size: 3, sort: 'title,asc' }),
  });

  return (
    <Stack spacing={4}>
      <Box
        component="section"
        sx={{
          p: { xs: 3, md: 6 },
          borderRadius: 3,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
        }}
      >
        <Typography variant="h2" component="h1" gutterBottom>
          Small groups. Big landscapes.
        </Typography>
        <Typography variant="h6" sx={{ maxWidth: 680, mb: 3, opacity: 0.92 }}>
          Curated journeys with local guides, thoughtful stays and transparent pricing — including GST, always.
        </Typography>
        <Button component={RouterLink} to="/tours" variant="contained" color="secondary" size="large">
          Explore tours
        </Button>
      </Box>

      <Box component="section" aria-labelledby="featured-heading">
        <Typography id="featured-heading" variant="h4" component="h2" gutterBottom>
          Featured journeys
        </Typography>
        <QueryBoundary
          isPending={query.isPending}
          isError={query.isError}
          error={query.error}
          refetch={() => void query.refetch()}
        >
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' } }}>
            {(query.data?.content ?? []).map((tour) => (
              <Card key={tour.id} variant="outlined">
                <CardContent>
                  <Typography variant="h6" component="h3" gutterBottom>
                    {tour.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {tour.destination} · {tour.durationDays} days
                  </Typography>
                  <Typography variant="body2">{tour.summary}</Typography>
                </CardContent>
                <CardContent>
                  <Button component={RouterLink} to={`/tours/${tour.code}`} size="small">
                    View departures
                  </Button>
                </CardContent>
              </Card>
            ))}
          </Box>
        </QueryBoundary>
      </Box>
      <PageHeader title="How it works" subtitle="Pick a departure, reserve seats, pay securely and download your GST invoice." />
    </Stack>
  );
}
