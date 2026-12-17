import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({ title, description, action, actionLabel, actionHref, onAction }: EmptyStateProps) {
  const fallbackAction = actionLabel
    ? actionHref
      ? (
          <Button component={RouterLink} to={actionHref} variant="contained">
            {actionLabel}
          </Button>
        )
      : onAction
        ? (
            <Button onClick={onAction} variant="contained">
              {actionLabel}
            </Button>
          )
        : null
    : null;

  return (
    <Box
      sx={{
        textAlign: 'center',
        py: 6,
        px: 2,
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
      }}
    >
      <Typography variant="h6" component="h2" gutterBottom>
        {title}
      </Typography>
      {description ? (
        <Typography variant="body2" color="text.secondary" sx={{ mx: 'auto', maxWidth: 520, mb: 2 }}>
          {description}
        </Typography>
      ) : null}
      {action ?? fallbackAction}
    </Box>
  );
}
