import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QueryBoundary } from './QueryBoundary';

describe('QueryBoundary', () => {
  it('shows a loading skeleton while pending', () => {
    render(
      <QueryBoundary isPending>
        <div>content</div>
      </QueryBoundary>,
    );
    expect(screen.getByTestId('query-skeleton')).toBeInTheDocument();
    expect(screen.queryByText('content')).not.toBeInTheDocument();
  });

  it('shows an error with retry action', () => {
    const refetch = vi.fn();
    render(
      <QueryBoundary isError error={{ message: 'boom' }} refetch={refetch}>
        <div>content</div>
      </QueryBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    screen.getByRole('button', { name: /retry/i }).click();
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('shows an empty state', () => {
    render(
      <QueryBoundary empty emptyTitle="Nothing here" emptyDescription="Try later">
        <div>content</div>
      </QueryBoundary>,
    );
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByText('Try later')).toBeInTheDocument();
  });

  it('renders children on success', () => {
    render(
      <QueryBoundary>
        <div>content</div>
      </QueryBoundary>,
    );
    expect(screen.getByText('content')).toBeInTheDocument();
  });
});
