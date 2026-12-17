import type { TypographyProps } from '@mui/material/Typography';
import Typography from '@mui/material/Typography';
import { formatDate } from '@/shared/utils/format';

interface DateTextProps extends Omit<TypographyProps, 'children'> {
  value: string | null | undefined;
  withTime?: boolean;
}

export function DateText({ value, withTime = false, ...props }: DateTextProps) {
  return (
    <Typography component="time" dateTime={value ?? undefined} {...props}>
      {formatDate(value, withTime)}
    </Typography>
  );
}
