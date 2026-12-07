import { isApiError } from '@servo/api-client/errors';
import { type FieldValues, type Path, type UseFormSetError } from 'react-hook-form';

/**
 * Copies field-level problems (`errors[].path` of a VALIDATION_FAILED Problem Details) onto
 * react-hook-form fields. Returns true when at least one field error was applied, so the
 * caller can skip the generic form error.
 */
export function applyProblemFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  if (!isApiError(error) || !error.problem?.errors) return false;
  let applied = false;
  for (const issue of error.problem.errors) {
    const field = fields.find((f) => f === issue.path);
    if (!field) continue;
    setError(field, { type: issue.code ?? 'server', message: issue.message });
    applied = true;
  }
  return applied;
}
