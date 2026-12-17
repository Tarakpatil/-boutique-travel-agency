import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiProblemError } from '@/shared/api/errors';

type SetError<T extends FieldValues> = UseFormSetError<T>;

/** Maps RFC7807 `fieldErrors` onto React Hook Form fields. */
export function applyProblemFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: SetError<T>,
  aliases: Partial<Record<string, Path<T>>> = {},
): boolean {
  if (!(error instanceof ApiProblemError) || Object.keys(error.fieldErrors).length === 0) return false;
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    const field = aliases[key] ?? (key as Path<T>);
    setError(field, { type: 'server', message });
  }
  return true;
}
