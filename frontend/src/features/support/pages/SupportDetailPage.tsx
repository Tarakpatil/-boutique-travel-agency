import {
  Alert,
  Box,
  Button,
  Divider,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '@/shared/api/http';
import type { SupportTicketDetail } from '@/shared/api/types';
import { DateText } from '@/shared/components/DateText';
import { EmptyState } from '@/shared/components/EmptyState';
import { HelpLink } from '@/shared/components/HelpLink';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { StatusChip } from '@/shared/components/StatusChip';

const REPLY_MAX = 2000;

type MessagePayload = {
  message: string;
};

export function SupportDetailPage() {
  const { ticketId = '' } = useParams();
  const queryClient = useQueryClient();
  const [reply, setReply] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [snack, setSnack] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const query = useQuery<SupportTicketDetail>({
    queryKey: ['support-ticket', ticketId],
    queryFn: async () => {
      const { data } = await api.get<SupportTicketDetail>(`/support/tickets/${ticketId}`);
      return data;
    },
    enabled: Boolean(ticketId),
    refetchOnWindowFocus: true,
  });

  const replyMutation = useMutation({
    mutationFn: async (payload: MessagePayload) => {
      const { data } = await api.post<SupportTicketDetail>(`/support/tickets/${ticketId}/messages`, payload);
      return data;
    },
    onSuccess: async () => {
      setReply('');
      setReplyError(null);
      setSnack({ open: true, message: 'Reply sent.', severity: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['support-ticket', ticketId] });
      await queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
    },
    onError: () => {
      setSnack({ open: true, message: 'Could not send your reply. Please try again.', severity: 'error' });
    },
  });

  const closeMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<SupportTicketDetail>(`/support/tickets/${ticketId}/close`);
      return data;
    },
    onSuccess: async () => {
      setSnack({ open: true, message: 'Ticket closed.', severity: 'success' });
      await queryClient.invalidateQueries({ queryKey: ['support-ticket', ticketId] });
      await queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
    },
    onError: () => {
      setSnack({ open: true, message: 'Could not close the ticket. Please try again.', severity: 'error' });
    },
  });

  const ticket = query.data;
  const isClosed = ticket?.status === 'CLOSED';

  const handleSendReply = async () => {
    const trimmed = reply.trim();
    if (trimmed.length < 2) {
      setReplyError('Reply must be at least 2 characters.');
      return;
    }
    if (trimmed.length > REPLY_MAX) {
      setReplyError(`Reply must be ${REPLY_MAX} characters or fewer.`);
      return;
    }
    setReplyError(null);
    await replyMutation.mutateAsync({ message: trimmed });
  };

  return (
    <Box component="section" aria-labelledby="support-ticket-detail-heading">
      <PageHeader
        title={ticket ? ticket.subject : 'Support ticket'}
        subtitle={ticket ? `Ticket #${ticket.id}` : 'View and respond to your support request.'}
        action={<HelpLink />}
      />

      <QueryBoundary
        isLoading={query.isLoading}
        error={query.error}
        isEmpty={!query.isLoading && !query.error && !ticket}
        empty={
          <EmptyState
            title="Ticket not found"
            description="We couldn't find this ticket. It may have been removed or you may not have access."
            actionLabel="Back to tickets"
            actionHref="/support"
          />
        }
        onRetry={() => {
          void query.refetch();
        }}
      >
        {ticket ? (
          <Stack spacing={2} sx={{ mt: 2 }}>
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', sm: 'center' }}
              >
                <Stack spacing={0.5}>
                  <Typography variant="body2" color="text.secondary">
                    Category: {ticket.category ?? 'General'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Created <DateText value={ticket.createdAt} />
                    {ticket.updatedAt ? (
                      <>
                        {' · Updated '}
                        <DateText value={ticket.updatedAt} />
                      </>
                    ) : null}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <StatusChip status={ticket.status} />
                  <Button
                    variant="outlined"
                    color="inherit"
                    onClick={() => {
                      void closeMutation.mutateAsync();
                    }}
                    disabled={isClosed || closeMutation.isPending}
                    aria-label="Close ticket"
                  >
                    {closeMutation.isPending ? 'Closing…' : 'Close ticket'}
                  </Button>
                </Stack>
              </Stack>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography variant="h6" component="h2" gutterBottom>
                Conversation
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Stack spacing={2} aria-live="polite" aria-label="Ticket messages">
                {(ticket.messages ?? []).length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No messages yet.
                  </Typography>
                ) : (
                  (ticket.messages ?? []).map((message) => {
                    const isStaff = message.authorRole === 'ADMIN';
                    return (
                      <Box
                        key={message.id}
                        sx={{
                          alignSelf: isStaff ? 'flex-start' : 'flex-end',
                          maxWidth: '100%',
                          width: { xs: '100%', sm: '85%' },
                          p: 1.5,
                          borderRadius: 2,
                          bgcolor: isStaff ? 'action.hover' : 'primary.main',
                          color: isStaff ? 'text.primary' : 'primary.contrastText',
                          border: '1px solid',
                          borderColor: isStaff ? 'divider' : 'primary.main',
                        }}
                      >
                        <Stack direction="row" justifyContent="space-between" spacing={2} alignItems="baseline">
                          <Typography variant="subtitle2" component="p">
                            {isStaff ? 'Support team' : 'You'}
                          </Typography>
                          <Typography
                            variant="caption"
                            component="p"
                            sx={{ color: isStaff ? 'text.secondary' : 'primary.contrastText', opacity: isStaff ? 1 : 0.9 }}
                          >
                            <DateText value={message.createdAt} />
                          </Typography>
                        </Stack>
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', mt: 0.5 }}>
                          {message.body}
                        </Typography>
                      </Box>
                    );
                  })
                )}
              </Stack>
            </Paper>

            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography variant="h6" component="h2" gutterBottom>
                Reply
              </Typography>
              {isClosed ? (
                <Alert severity="info" role="status">
                  This ticket is closed. Reopen by creating a new ticket if you need more help.
                </Alert>
              ) : (
                <Stack spacing={1.5}>
                  <TextField
                    label="Your message"
                    multiline
                    minRows={4}
                    fullWidth
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    error={Boolean(replyError)}
                    helperText={replyError ?? `${reply.length}/${REPLY_MAX} characters`}
                    inputProps={{ maxLength: REPLY_MAX, 'aria-label': 'Reply message' }}
                    disabled={replyMutation.isPending}
                  />
                  <Stack direction="row" justifyContent="flex-end">
                    <Button
                      variant="contained"
                      onClick={() => {
                        void handleSendReply();
                      }}
                      disabled={replyMutation.isPending || reply.trim().length === 0}
                    >
                      {replyMutation.isPending ? 'Sending…' : 'Send reply'}
                    </Button>
                  </Stack>
                </Stack>
              )}
            </Paper>

            {query.isFetching && !query.isLoading ? (
              <Typography role="status" aria-live="polite" variant="body2" color="text.secondary">
                Syncing latest messages…
              </Typography>
            ) : null}
          </Stack>
        ) : null}
      </QueryBoundary>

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

export default SupportDetailPage;
