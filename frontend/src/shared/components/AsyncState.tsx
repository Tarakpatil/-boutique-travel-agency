import type { ReactNode } from 'react';
import { QueryBoundary } from './QueryBoundary';

export type AsyncStatus = 'idle' | 'pending' | 'error' | 'empty' | 'success';

interface AsyncStateProps {
  status: AsyncStatus;
  error?: unknown;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  children: ReactNode;
}

/** Small convenience wrapper for non-query async state (mutations, downloads, silent refresh). */
export function AsyncState({
  status,
  error,
  onRetry,
  emptyTitle,
  emptyDescription,
  emptyAction,
  children,
}: AsyncStateProps) {
  return (
    <QueryBoundary
      isPending={status === 'pending'}
      isError={status === 'error'}
      error={error}
      refetch={onRetry}
      empty={status === 'empty'}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      emptyAction={emptyAction}
    >
      {children}
    </QueryBoundary>
  );
}
