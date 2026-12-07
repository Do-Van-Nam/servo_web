import { ErrorCode, isProblemDetails, type ProblemDetails } from '@servo/contracts';

/** Code used when the request never reached the API (offline, DNS, CORS…). */
export const NETWORK_ERROR_CODE = 'NETWORK';

const STATUS_CODES: Record<number, ErrorCode> = {
  400: ErrorCode.VALIDATION_FAILED,
  401: ErrorCode.UNAUTHENTICATED,
  403: ErrorCode.FORBIDDEN,
  404: ErrorCode.NOT_FOUND,
  409: ErrorCode.CONFLICT,
  413: ErrorCode.PAYLOAD_TOO_LARGE,
  422: ErrorCode.VALIDATION_FAILED,
  429: ErrorCode.RATE_LIMITED,
};

/** Error thrown for every non-2xx API response; carries the RFC 9457 Problem Details body. */
export class ApiError extends Error {
  readonly status: number;
  /** `ErrorCode` from contracts when the API sent one, otherwise derived from the status. */
  readonly code: string;
  readonly problem: ProblemDetails | null;

  constructor(status: number, problem: ProblemDetails | null, message?: string) {
    const code = problem?.code ?? STATUS_CODES[status] ?? ErrorCode.INTERNAL;
    super(message ?? problem?.detail ?? problem?.title ?? `API request failed (${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.problem = problem;
  }

  static network(cause: unknown): ApiError {
    const err = new ApiError(0, null, 'Network request failed');
    Object.defineProperty(err, 'code', { value: NETWORK_ERROR_CODE });
    Object.defineProperty(err, 'cause', { value: cause });
    return err;
  }
}

export const isApiError = (value: unknown): value is ApiError => value instanceof ApiError;

/** Reads a failed response into an `ApiError` (tolerates non-JSON bodies). */
export async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  return new ApiError(response.status, isProblemDetails(body) ? body : null);
}
