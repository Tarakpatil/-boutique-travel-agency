import type { ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import { toApiProblemError } from '@/shared/api/errors';
import { EmptyState } from './EmptyState';

interface QueryBoundaryProps {
  /** TanStack Query v5 name, with v4/legacy aliases for compatibility. */
  isPending?: boolean;
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  refetch?: () => void;
  onRetry?: () => void;
  empty?: boolean | ReactNode;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  skeleton?: ReactNode;
  children: ReactNode;
}

export function QuerySkeleton() {
  return (
    <Stack spacing={2} role="status" aria-label="Loading content" data-testid="query-skeleton">
      <Skeleton variant="text" width="45%" height={40} />
      <Skeleton variant="rectangular" height={120} />
      <Skeleton variant="rectangular" height={120} />
    </Stack>
  );
}

export function QueryBoundary({
  isPending,
  isLoading,
  isError = false,
  error,
  refetch,
  onRetry,
  empty = false,
  isEmpty = false,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
  emptyAction,
  skeleton,
  children,
}: QueryBoundaryProps) {
  if ((isPending ?? isLoading) === true) return skeleton ?? <QuerySkeleton />;

  const retry = onRetry ?? refetch;

  if (isError) {
    const problem = toApiProblemError(error);
    return (
      <Alert
        severity="error"
        role="alert"
        action={
          retry ? (
            <Button color="inherit" size="small" onClick={retry}>
              Retry
            </Button>
          ) : undefined
        }
      >
        <strong>{problem.title}</strong>
        <Box component="p" sx={{ mt: 0.5, mb: 0 }}>
          {problem.message}
        </Box>
      </Alert>
    );
  }

  if (isEmpty || (typeof empty === 'boolean' && empty)) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  if (typeof empty === 'object' && empty !== null) return <>{empty}</>;

  return <>{children}</>;
}

export default QueryBoundary;
