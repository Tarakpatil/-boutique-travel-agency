import type { AxiosError } from 'axios';
import type { ProblemResponse } from './types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Typed client-side representation of Spring's `application/problem+json` response. */
export class ApiProblemError extends Error {
  readonly title: string;
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: Record<string, string>;
  readonly problem: ProblemResponse;

  constructor(problem: ProblemResponse, fallbackMessage = 'Request failed') {
    super(problem.detail || problem.title || fallbackMessage);
    this.name = 'ApiProblemError';
    this.title = problem.title || 'Request failed';
    this.status = problem.status;
    this.code = problem.code ?? problem.title ?? 'UNKNOWN_ERROR';
    this.fieldErrors = problem.fieldErrors ?? {};
    this.problem = problem;
  }
}

export function toApiProblemError(error: unknown): ApiProblemError {
  if (error instanceof ApiProblemError) return error;

  const axiosError = error as AxiosError<unknown> | null;
  const status = axiosError?.response?.status ?? 0;
  const data = axiosError?.response?.data;

  if (isRecord(data)) {
    const problem: ProblemResponse = {
      type: typeof data['type'] === 'string' ? data['type'] : undefined,
      title: typeof data['title'] === 'string' ? data['title'] : 'Request failed',
      status: typeof data['status'] === 'number' ? data['status'] : status,
      detail: typeof data['detail'] === 'string' ? data['detail'] : typeof data['message'] === 'string' ? data['message'] : 'Request failed',
      instance: typeof data['instance'] === 'string' ? data['instance'] : undefined,
      code: typeof data['code'] === 'string' ? data['code'] : undefined,
      fieldErrors: isRecord(data['fieldErrors'])
        ? Object.fromEntries(
            Object.entries(data['fieldErrors']).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
          )
        : undefined,
    };
    return new ApiProblemError(problem, axiosError?.message);
  }

  return new ApiProblemError({
    title: 'Network error',
    status,
    detail: axiosError?.message || 'Unable to reach the server. Please try again.',
    code: 'NETWORK_ERROR',
  });
}

export function isConflict(error: unknown): boolean {
  return error instanceof ApiProblemError && error.status === 409;
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiProblemError && error.status === 401;
}
