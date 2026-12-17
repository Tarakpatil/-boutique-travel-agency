import { Alert, Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { api } from '@/shared/api/http';
import type { SupportStatus, SupportTicketSummary } from '@/shared/api/types';
import { DateText } from '@/shared/components/DateText';
import { EmptyState } from '@/shared/components/EmptyState';
import { HelpLink } from '@/shared/components/HelpLink';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { StatusChip } from '@/shared/components/StatusChip';

const STATUS_OPTIONS: Array<'ALL' | SupportStatus> = ['ALL', 'OPEN', 'IN_PROGRESS', 'CLOSED'];

export function SupportListPage() {
  const [status, setStatus] = useState<'ALL' | SupportStatus>('ALL');

  const query = useQuery<SupportTicketSummary[]>({
    queryKey: ['support-tickets', status],
    queryFn: async () => {
      const params = status === 'ALL' ? undefined : { status };
      const { data } = await api.get<SupportTicketSummary[]>('/support/tickets', { params });
      return data;
    },
    refetchOnWindowFocus: true,
  });

  const tickets = useMemo(() => query.data ?? [], [query.data]);

  return (
    <Box component="section" aria-labelledby="support-tickets-heading">
      <PageHeader
        title="Support tickets"
        subtitle="Track your requests and continue conversations with support."
        action={<HelpLink />}
      />

      <Stack spacing={2} sx={{ mt: 2 }}>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap aria-label="Filter tickets by status">
          {STATUS_OPTIONS.map((option) => {
            const selected = status === option;
            return (
              <Chip
                key={option}
                label={option === 'ALL' ? 'All' : option.replace('_', ' ')}
                color={selected ? 'primary' : 'default'}
                variant={selected ? 'filled' : 'outlined'}
                onClick={() => setStatus(option)}
                aria-pressed={selected}
              />
            );
          })}
        </Stack>

        <QueryBoundary
          isLoading={query.isLoading}
          error={query.error}
          isEmpty={!query.isLoading && !query.error && tickets.length === 0}
          empty={
            <EmptyState
              title="No support tickets"
              description="You don't have any tickets for this filter. Create a ticket if you need help."
              actionLabel="Create ticket"
              actionHref="/support/new"
            />
          }
          onRetry={() => {
            void query.refetch();
          }}
        >
          <Stack spacing={2} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
            {tickets.map((ticket) => (
              <Paper
                key={ticket.id}
                component="li"
                variant="outlined"
                sx={{ p: 2 }}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                >
                  <Box>
                    <Typography
                      component={RouterLink}
                      to={`/support/${ticket.id}`}
                      variant="h6"
                      color="text.primary"
                      sx={{ textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                    >
                      {ticket.subject}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Ticket #{ticket.id}
                      {ticket.category ? ` · ${ticket.category}` : ''}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Updated <DateText value={ticket.updatedAt ?? ticket.createdAt} />
                    </Typography>
                  </Box>
                  <StatusChip status={ticket.status} />
                </Stack>
              </Paper>
            ))}
          </Stack>
        </QueryBoundary>

        {query.isFetching && !query.isLoading ? (
          <Alert severity="info" role="status" aria-live="polite">
            Updating tickets…
          </Alert>
        ) : null}
      </Stack>
    </Box>
  );
}

export default SupportListPage;
