import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { api } from '@/shared/api/http';
import type { AdminRefund } from '@/shared/api/types';
import { DateText } from '@/shared/components/DateText';
import { EmptyState } from '@/shared/components/EmptyState';
import { Money } from '@/shared/components/Money';
import { PageHeader } from '@/shared/components/PageHeader';
import { QueryBoundary } from '@/shared/components/QueryBoundary';
import { StatusChip } from '@/shared/components/StatusChip';

type RefundStatusFilter = 'PENDING' | 'PROCESSED' | 'FAILED';

const FILTERS: RefundStatusFilter[] = ['PENDING', 'PROCESSED', 'FAILED'];

type DecisionPayload = { approve: boolean; note?: string };

export function AdminRefundsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RefundStatusFilter>('PENDING');
  const [decisionTarget, setDecisionTarget] = useState<{ refund: AdminRefund; approve: boolean } | null>(null);
  const [note, setNote] = useState('');
  const [snack, setSnack] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const query = useQuery<AdminRefund[]>({
    queryKey: ['admin-refunds', status],
    queryFn: async () => {
      const { data } = await api.get<AdminRefund[]>('/admin/refunds', { params: { status } });
      return data;
    },
    refetchOnWindowFocus: true,
  });

  const decisionMutation = useMutation({
    mutationFn: async ({ refundId, payload }: { refundId: string; payload: DecisionPayload }) => {
      await api.post(`/admin/refunds/${refundId}/decision`, payload);
    },
    onSuccess: async (_data, variables) => {
      setSnack({
        open: true,
        message: variables.payload.approve ? 'Refund approved.' : 'Refund rejected.',
        severity: 'success',
      });
      setDecisionTarget(null);
      setNote('');
      await queryClient.invalidateQueries({ queryKey: ['admin-refunds'] });
    },
    onError: () => {
      setSnack({ open: true, message: 'Could not submit refund decision. Please try again.', severity: 'error' });
    },
  });

  const refunds = useMemo(() => query.data ?? [], [query.data]);

  const openDecision = (refund: AdminRefund, approve: boolean) => {
    setDecisionTarget({ refund, approve });
    setNote('');
  };

  const confirmDecision = async () => {
    if (!decisionTarget) return;
    const payload: DecisionPayload = {
      approve: decisionTarget.approve,
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    await decisionMutation.mutateAsync({ refundId: String(decisionTarget.refund.id), payload });
  };

  return (
    <Box component="section" aria-labelledby="admin-refunds-heading">
      <PageHeader
        title="Refunds"
        subtitle="Review refund requests and record approval decisions."
      />

      <Stack spacing={2} sx={{ mt: 2 }}>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap aria-label="Filter refunds by status">
          {FILTERS.map((option) => {
            const selected = status === option;
            return (
              <Chip
                key={option}
                label={option}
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
          isEmpty={!query.isLoading && !query.error && refunds.length === 0}
          empty={
            <EmptyState
              title="No refunds found"
              description={`There are no ${status.toLowerCase()} refunds at the moment.`}
            />
          }
          onRetry={() => {
            void query.refetch();
          }}
        >
          <Stack spacing={2}>
            {refunds.map((refund) => {
              const isPending = (refund.status ?? status) === 'PENDING';
              return (
                <Paper key={String(refund.id)} variant="outlined" sx={{ p: 2 }}>
                  <Stack spacing={1.5}>
                    <Stack
                      direction={{ xs: 'column', md: 'row' }}
                      spacing={1}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', md: 'center' }}
                    >
                      <Box>
                        <Typography variant="h6" component="h2">
                          Refund #{refund.id}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Order {refund.orderId ?? '—'}
                          {refund.paymentId ? ` · Payment ${refund.paymentId}` : ''}
                        </Typography>
                      </Box>
                      <StatusChip status={refund.status ?? status} />
                    </Stack>

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} flexWrap="wrap" useFlexGap>
                      <Typography variant="body2">
                        <strong>Amount:</strong>{' '}
                        <Money amount={refund.amount} currency={refund.currency ?? 'INR'} />
                      </Typography>
                      <Typography variant="body2">
                        <strong>Requested:</strong> <DateText value={refund.createdAt ?? refund.requestedAt} />
                      </Typography>
                      {refund.reason ? (
                        <Typography variant="body2">
                          <strong>Reason:</strong> {refund.reason}
                        </Typography>
                      ) : null}
                    </Stack>

                    {refund.note ? (
                      <Alert severity="info" variant="outlined">
                        <Typography variant="body2">
                          <strong>Note:</strong> {refund.note}
                        </Typography>
                      </Alert>
                    ) : null}

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                      <Button
                        variant="contained"
                        color="primary"
                        onClick={() => openDecision(refund, true)}
                        disabled={!isPending || decisionMutation.isPending}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="outlined"
                        color="error"
                        onClick={() => openDecision(refund, false)}
                        disabled={!isPending || decisionMutation.isPending}
                      >
                        Reject
                      </Button>
                      {!isPending ? (
                        <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
                          This refund has already been processed.
                        </Typography>
                      ) : null}
                    </Stack>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        </QueryBoundary>

        {query.isFetching && !query.isLoading ? (
          <Typography role="status" aria-live="polite" variant="body2" color="text.secondary">
            Refreshing refunds…
          </Typography>
        ) : null}
      </Stack>

      <Dialog open={Boolean(decisionTarget)} onClose={() => setDecisionTarget(null)} fullWidth maxWidth="sm">
        <DialogTitle>
          {decisionTarget?.approve ? 'Approve refund' : 'Reject refund'}
          {decisionTarget ? ` #${decisionTarget.refund.id}` : ''}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {decisionTarget?.approve
                ? 'Confirm that this refund should be approved. You can add an optional note for the audit trail.'
                : 'Confirm that this refund should be rejected. Add a note to explain the reason (optional but recommended).'}
            </Typography>
            {decisionTarget ? (
              <Typography variant="body2">
                Amount:{' '}
                <strong>
                  <Money amount={decisionTarget.refund.amount} currency={decisionTarget.refund.currency ?? 'INR'} />
                </strong>
              </Typography>
            ) : null}
            <TextField
              label="Decision note (optional)"
              multiline
              minRows={3}
              fullWidth
              value={note}
              onChange={(event) => setNote(event.target.value)}
              inputProps={{ 'aria-label': 'Refund decision note' }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDecisionTarget(null)} disabled={decisionMutation.isPending}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              void confirmDecision();
            }}
            variant="contained"
            color={decisionTarget?.approve ? 'primary' : 'error'}
            disabled={decisionMutation.isPending}
          >
            {decisionMutation.isPending ? 'Submitting…' : decisionTarget?.approve ? 'Confirm approval' : 'Confirm rejection'}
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

export default AdminRefundsPage;
