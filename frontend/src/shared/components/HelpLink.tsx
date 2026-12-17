import Button from '@mui/material/Button';
import { Link as RouterLink } from 'react-router-dom';
import type { SupportCategory } from '@/shared/api/types';

interface HelpLinkProps {
  orderId?: number | null;
  category?: SupportCategory;
  label?: string;
}

export function HelpLink({ orderId, category = 'OTHER', label = 'Need help?' }: HelpLinkProps) {
  const params = new URLSearchParams();
  if (orderId !== null && orderId !== undefined) params.set('orderId', String(orderId));
  if (category) params.set('category', category);
  const query = params.toString();

  return (
    <Button
      component={RouterLink}
      to={`/support/new${query ? `?${query}` : ''}`}
      variant="text"
      size="small"
      className="no-print"
    >
      {label}
    </Button>
  );
}
