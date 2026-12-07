import { isApiError, NETWORK_ERROR_CODE } from '@servo/api-client/errors';
import { ErrorCode } from '@servo/contracts';

const KNOWN_CODES = new Set<string>([...Object.values(ErrorCode), NETWORK_ERROR_CODE]);

/** Key under the `errors` message namespace for any thrown value. */
export type ErrorMessageKey = ErrorCode | typeof NETWORK_ERROR_CODE | 'unknown';

/** Maps an error (usually `ApiError`) to an `errors.*` i18n key. */
export function errorMessageKey(error: unknown): ErrorMessageKey {
  if (isApiError(error) && KNOWN_CODES.has(error.code)) return error.code as ErrorMessageKey;
  return 'unknown';
}
