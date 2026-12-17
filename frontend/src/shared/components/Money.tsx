import type { ReactNode } from 'react';
import type { TypographyProps } from '@mui/material/Typography';
import Typography from '@mui/material/Typography';
import { formatMoney } from '@/shared/utils/format';

interface MoneyProps extends Omit<TypographyProps, 'children'> {
  value?: string | number | null | undefined;
  amount?: string | number | null | undefined;
  currency?: string;
  children?: ReactNode;
}

export function Money({ value, amount, currency = 'INR', children, ...props }: MoneyProps) {
  const source = value ?? amount ?? children;
  const numeric = typeof source === 'number' || typeof source === 'string' ? source : null;
  return (
    <Typography component="span" {...props}>
      {formatMoney(numeric, currency)}
    </Typography>
  );
}
