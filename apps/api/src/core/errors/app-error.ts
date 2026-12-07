import { ErrorCode } from '@servo/contracts';

/** Default HTTP status for each error code (used when an error does not specify one). */
export const ERROR_STATUS: Readonly<Record<ErrorCode, number>> = {
  [ErrorCode.VALIDATION_FAILED]: 400,
  [ErrorCode.UNAUTHENTICATED]: 401,
  [ErrorCode.FORBIDDEN]: 403,
  [ErrorCode.NOT_FOUND]: 404,
  [ErrorCode.CONFLICT]: 409,
  [ErrorCode.RATE_LIMITED]: 429,
  [ErrorCode.CSRF_INVALID]: 403,
  [ErrorCode.PAYLOAD_TOO_LARGE]: 413,
  [ErrorCode.INTERNAL]: 500,
  [ErrorCode.INVALID_CREDENTIALS]: 401,
  [ErrorCode.EMAIL_TAKEN]: 409,
  [ErrorCode.EMAIL_NOT_VERIFIED]: 403,
  [ErrorCode.TOKEN_INVALID]: 400,
  [ErrorCode.TOKEN_EXPIRED]: 400,
  [ErrorCode.REFRESH_TOKEN_REUSED]: 401,
  [ErrorCode.WEAK_PASSWORD]: 400,
  [ErrorCode.DISH_UNAVAILABLE]: 409,
  [ErrorCode.CART_EMPTY]: 400,
  [ErrorCode.ORDER_INVALID_TRANSITION]: 409,
  [ErrorCode.TABLE_NAME_TAKEN]: 409,
  [ErrorCode.TABLE_HAS_OPEN_ORDERS]: 409,
  [ErrorCode.TABLE_NOTHING_TO_BILL]: 409,
  [ErrorCode.SLOT_FULLY_BOOKED]: 409,
  [ErrorCode.SLOT_IN_PAST]: 400,
  [ErrorCode.DELIVERY_ADDRESS_REQUIRED]: 400,
  [ErrorCode.STAFF_PIN_TAKEN]: 409,
  [ErrorCode.CANNOT_DELETE_SELF]: 409,
};

export interface AppErrorOptions {
  /** Overrides the default status of `code`. */
  status?: number;
  cause?: unknown;
}

/**
 * Base error for every expected failure. Framework-free so domain code can extend it;
 * the global exception filter turns it into RFC 9457 Problem Details.
 */
export class AppError extends Error {
  readonly status: number;

  constructor(
    readonly code: ErrorCode,
    message?: string,
    options: AppErrorOptions = {},
  ) {
    super(message ?? code, { cause: options.cause });
    this.name = new.target.name;
    this.status = options.status ?? ERROR_STATUS[code];
  }
}

/** Business-rule violation raised by domain / application code. */
export class DomainError extends AppError {}
