import Chip from '@mui/material/Chip';
import type { ChipProps } from '@mui/material/Chip';
import { humanizeToken } from '@/shared/utils/format';

const SEVERITY: Record<string, ChipProps['color']> = {
  CONFIRMED: 'success',
  COMPLETED: 'success',
  PROCESSED: 'success',
  RESOLVED: 'success',
  PAID: 'success',
  CAPTURED: 'success',
  ISSUED: 'success',
  PENDING: 'warning',
  PENDING_PAYMENT: 'warning',
  IN_PROGRESS: 'info',
  OPEN: 'info',
  FAILED: 'error',
  CANCELLED: 'error',
  EXPIRED: 'error',
  REFUNDED: 'error',
  CLOSED: 'default',
  DRAFT: 'default',
};

interface StatusChipProps {
  status: string;
  label?: string;
  size?: ChipProps['size'];
}

/** Status is always shown as text as well as colour, so it is not colour-only. */
export function StatusChip({ status, label, size = 'small' }: StatusChipProps) {
  return (
    <Chip
      size={size}
      color={SEVERITY[status] ?? 'default'}
      variant={SEVERITY[status] ? 'filled' : 'outlined'}
      label={label ?? humanizeToken(status)}
      aria-label={`Status: ${label ?? humanizeToken(status)}`}
      icon={<span aria-hidden="true">{SEVERITY[status] === 'error' ? '!' : '•'}</span>}
    />
  );
}
