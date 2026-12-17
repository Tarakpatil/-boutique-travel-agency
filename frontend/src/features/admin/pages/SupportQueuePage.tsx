import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { api } from '@/shared/api/http';
import type { SupportStatus, SupportTicketSummary } from '@/shared/api/types';
import { DateText } from '@/shared/components/DateText';
import { EmptyState } from '@/shared/components/EmptyState';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { StatusChip } from '@/shared/components/StatusChip';

const STATUS_OPTIONS: Array<'ALL' | SupportStatus> = ['ALL', 'OPEN', 'IN_PROGRESS', 'CLOSED'];

type ReplyPayload = { message: string };
type StatusPayload = { status: SupportStatus };

export function SupportQueuePage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<'ALL' | SupportStatus>('OPEN');
  const [activeTicket, setActiveTicket] = useState<SupportTicketSummary | null>(null);
  const [reply, setReply] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [snack, setSnack] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const query = useQuery<SupportTicketSummary[]>({
    queryKey: ['admin-support-tickets', status],
    queryFn: async () => {
      const params = status === 'ALL' ? undefined : { status };
      const { data } = await api.get<SupportTicketSummary[]>('/admin/support/tickets', { params });
      return data;
    },
    refetchOnWindowFocus: true,
  });

  const replyMutation = useMutation({
    mutationFn: async ({ ticketId, payload }: { ticketId: string; payload: ReplyPayload }) => {
      await api.post(`/admin/support/tickets/${ticketId}/reply`, payload);
    },
    onSuccess: async () => {
      setSnack({ open: true, message: 'Reply sent to customer.', severity: 'success' });
      setReply('');
      setReplyError(null);
      setActiveTicket(null);
      await queryClient.invalidateQueries({ queryKey: ['admin-support-tickets'] });
    },
    onError: () => {
      setSnack({ open: true, message: 'Failed to send reply.', severity: 'error' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ ticketId, payload }: { ticketId: string; payload: StatusPayload }) => {
      await api.patch(`/admin/support/tickets/${ticketId}/status`, payload);
    },
    onSuccess: async () => {
      setSnack({ open: true, message: 'Ticket status updated.', severity: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['admin-support-tickets'] });
    },
    onError: () => {
      setSnack({ open: true, message: 'Failed to update status.', severity: 'error' });
    },
  });

  const tickets = useMemo(() => query.data ?? [], [query.data]);

  const handleSendReply = async () => {
    if (!activeTicket) return;
    const trimmed = reply.trim();
    if (trimmed.length < 2) {
      setReplyError('Reply must be at least 2 characters.');
      return;
    }
    setReplyError(null);
    await replyMutation.mutateAsync({ ticketId: String(activeTicket.id), payload: { message: trimmed } });
  };

  return (
    <Box component="section" aria-labelledby="admin-support-queue-heading">
      <PageHeader
        title="Support queue"
        subtitle="Review incoming tickets, reply to customers, and update ticket status."
      />

      <Stack spacing={2} sx={{ mt: 2 }}>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap aria-label="Filter by status">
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
              title="No tickets in this queue"
              description="There are no support tickets matching the selected filter."
            />
          }
          onRetry={() => {
            void query.refetch();
          }}
        >
          <Stack spacing={2}>
            {tickets.map((ticket) => (
              <Paper key={ticket.id} variant="outlined" sx={{ p: 2 }}>
                <Stack spacing={1.5}>
                  <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    spacing={1}
                    justifyContent="space-between"
                    alignItems={{ xs: 'flex-start', md: 'center' }}
                  >
                    <Box>
                      <Typography variant="h6" component="h2">
                        {ticket.subject}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Ticket #{ticket.id}
                        {ticket.category ? ` · ${ticket.category}` : ''}
                        {' · Updated '}
                        <DateText value={ticket.updatedAt ?? ticket.createdAt} />
                      </Typography>
                    </Box>
                    <StatusChip status={ticket.status} />
                  </Stack>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}>
                    <TextField
                      select
                      size="small"
                      label="Status"
                      value={ticket.status}
                      onChange={(event) => {
                        const nextStatus = event.target.value as SupportStatus;
                        void statusMutation.mutateAsync({
                          ticketId: String(ticket.id),
                          payload: { status: nextStatus },
                        });
                      }}
                      sx={{ minWidth: 180 }}
                      disabled={statusMutation.isPending}
                    >
                      {(['OPEN', 'IN_PROGRESS', 'CLOSED'] as SupportStatus[]).map((option) => (
                        <MenuItem key={option} value={option}>
                          {option.replace('_', ' ')}
                        </MenuItem>
                      ))}
                    </TextField>
                    <Button
                      variant="contained"
                      onClick={() => {
                        setActiveTicket(ticket);
                        setReply('');
                        setReplyError(null);
                      }}
                    >
                      Reply
                    </Button>
                  </Stack>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </QueryBoundary>

        {query.isFetching && !query.isLoading ? (
          <Typography role="status" aria-live="polite" variant="body2" color="text.secondary">
            Refreshing queue…
          </Typography>
        ) : null}
      </Stack>

      <Dialog open={Boolean(activeTicket)} onClose={() => setActiveTicket(null)} fullWidth maxWidth="sm">
        <DialogTitle>Reply to ticket {activeTicket ? `#${activeTicket.id}` : ''}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {activeTicket?.subject}
            </Typography>
            <TextField
              label="Reply message"
              multiline
              minRows={4}
              fullWidth
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              error={Boolean(replyError)}
              helperText={replyError ?? 'This message will be visible to the customer.'}
              inputProps={{ 'aria-label': 'Admin reply message' }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setActiveTicket(null)} disabled={replyMutation.isPending}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              void handleSendReply();
            }}
            variant="contained"
            disabled={replyMutation.isPending}
          >
            {replyMutation.isPending ? 'Sending…' : 'Send reply'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snack.open}
        autoHideDuration={3500}
        onClose={() => setSnack((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={snack.severity}
          variant="filled"
          onClose={() => setSnack((prev) => ({ ...prev, open: false }))}
          sx={{ width: '100%' }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default SupportQueuePage;
