import { z } from 'zod';

/** Stable machine-readable error codes shared by API and web (map to i18n keys `errors.<code>`). */
export const ErrorCode = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  CSRF_INVALID: 'CSRF_INVALID',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  INTERNAL: 'INTERNAL',
  // auth
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  REFRESH_TOKEN_REUSED: 'REFRESH_TOKEN_REUSED',
  WEAK_PASSWORD: 'WEAK_PASSWORD',
  // domain
  DISH_UNAVAILABLE: 'DISH_UNAVAILABLE',
  CART_EMPTY: 'CART_EMPTY',
  ORDER_INVALID_TRANSITION: 'ORDER_INVALID_TRANSITION',
  TABLE_NAME_TAKEN: 'TABLE_NAME_TAKEN',
  TABLE_HAS_OPEN_ORDERS: 'TABLE_HAS_OPEN_ORDERS',
  TABLE_NOTHING_TO_BILL: 'TABLE_NOTHING_TO_BILL',
  SLOT_FULLY_BOOKED: 'SLOT_FULLY_BOOKED',
  SLOT_IN_PAST: 'SLOT_IN_PAST',
  DELIVERY_ADDRESS_REQUIRED: 'DELIVERY_ADDRESS_REQUIRED',
  STAFF_PIN_TAKEN: 'STAFF_PIN_TAKEN',
  CANNOT_DELETE_SELF: 'CANNOT_DELETE_SELF',
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/** RFC 9457 Problem Details body returned by every API error. */
export const ProblemDetailsSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
  instance: z.string().optional(),
  code: z.string(),
  requestId: z.string().optional(),
  errors: z
    .array(z.object({ path: z.string(), message: z.string(), code: z.string().optional() }))
    .optional(),
});
export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;

export const isProblemDetails = (v: unknown): v is ProblemDetails =>
  ProblemDetailsSchema.safeParse(v).success;
