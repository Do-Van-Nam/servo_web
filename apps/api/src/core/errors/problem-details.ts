import { STATUS_CODES } from 'node:http';
import { HttpException } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { ErrorCode, type ProblemDetails } from '@servo/contracts';
import { ZodSerializationException, ZodValidationException } from 'nestjs-zod';
import { ZodError } from 'zod';
import { AppError } from './app-error';

export const PROBLEM_CONTENT_TYPE = 'application/problem+json';

export interface ProblemContext {
  /** Request path (`instance`). */
  instance?: string;
  requestId?: string;
}

export interface Problem {
  status: number;
  body: ProblemDetails;
  /** True for unexpected failures that must be logged / reported. */
  unexpected: boolean;
}

const STATUS_TO_CODE: Readonly<Record<number, ErrorCode>> = {
  400: ErrorCode.VALIDATION_FAILED,
  401: ErrorCode.UNAUTHENTICATED,
  403: ErrorCode.FORBIDDEN,
  404: ErrorCode.NOT_FOUND,
  409: ErrorCode.CONFLICT,
  413: ErrorCode.PAYLOAD_TOO_LARGE,
  429: ErrorCode.RATE_LIMITED,
};

const codeForStatus = (status: number): ErrorCode =>
  STATUS_TO_CODE[status] ?? (status >= 500 ? ErrorCode.INTERNAL : ErrorCode.VALIDATION_FAILED);

const problemType = (code: ErrorCode): string =>
  `urn:servo:problem:${code.toLowerCase().replace(/_/g, '-')}`;

function build(
  status: number,
  code: ErrorCode,
  detail: string | undefined,
  ctx: ProblemContext,
  extra: Partial<ProblemDetails> = {},
): ProblemDetails {
  return {
    type: problemType(code),
    title: STATUS_CODES[status] ?? 'Error',
    status,
    ...(detail ? { detail } : {}),
    ...(ctx.instance ? { instance: ctx.instance } : {}),
    code,
    ...(ctx.requestId ? { requestId: ctx.requestId } : {}),
    ...extra,
  };
}

export function zodIssues(error: ZodError): NonNullable<ProblemDetails['errors']> {
  return error.issues.map((issue) => ({
    path: issue.path.map(String).join('.'),
    message: issue.message,
    code: issue.code,
  }));
}

interface BodyParserError {
  type: string;
  status: number;
}

const isBodyParserError = (e: unknown): e is BodyParserError =>
  typeof e === 'object' &&
  e !== null &&
  typeof (e as { type?: unknown }).type === 'string' &&
  typeof (e as { status?: unknown }).status === 'number' &&
  (e as { type: string }).type.startsWith('entity.');

interface PrismaKnownError {
  name: 'PrismaClientKnownRequestError';
  code: string;
}

const isPrismaKnownError = (e: unknown): e is PrismaKnownError =>
  e instanceof Error &&
  e.name === 'PrismaClientKnownRequestError' &&
  typeof (e as { code?: unknown }).code === 'string';

/** Maps any thrown value to an RFC 9457 Problem Details response. Never leaks internals for 5xx. */
export function toProblem(exception: unknown, ctx: ProblemContext): Problem {
  if (exception instanceof AppError) {
    const unexpected = exception.status >= 500;
    return {
      status: exception.status,
      unexpected,
      body: build(
        exception.status,
        exception.code,
        unexpected ? 'Internal server error' : exception.message,
        ctx,
      ),
    };
  }

  if (exception instanceof ZodValidationException) {
    const zodError = exception.getZodError();
    return {
      status: 400,
      unexpected: false,
      body: build(400, ErrorCode.VALIDATION_FAILED, 'Request validation failed', ctx, {
        errors: zodError instanceof ZodError ? zodIssues(zodError) : [],
      }),
    };
  }

  if (exception instanceof ZodSerializationException) {
    return {
      status: 500,
      unexpected: true,
      body: build(500, ErrorCode.INTERNAL, 'Internal server error', ctx),
    };
  }

  if (exception instanceof ThrottlerException) {
    return {
      status: 429,
      unexpected: false,
      body: build(429, ErrorCode.RATE_LIMITED, 'Too many requests', ctx),
    };
  }

  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    const unexpected = status >= 500;
    return {
      status,
      unexpected,
      body: build(
        status,
        codeForStatus(status),
        unexpected ? 'Internal server error' : exception.message,
        ctx,
      ),
    };
  }

  if (isBodyParserError(exception)) {
    const tooLarge = exception.type === 'entity.too.large';
    const status = tooLarge ? 413 : exception.status;
    return {
      status,
      unexpected: status >= 500,
      body: build(
        status,
        tooLarge ? ErrorCode.PAYLOAD_TOO_LARGE : codeForStatus(status),
        tooLarge ? 'Request body too large' : 'Malformed request body',
        ctx,
      ),
    };
  }

  if (isPrismaKnownError(exception)) {
    if (exception.code === 'P2002') {
      return {
        status: 409,
        unexpected: false,
        body: build(409, ErrorCode.CONFLICT, 'Resource already exists', ctx),
      };
    }
    if (exception.code === 'P2025') {
      return {
        status: 404,
        unexpected: false,
        body: build(404, ErrorCode.NOT_FOUND, 'Resource not found', ctx),
      };
    }
  }

  return {
    status: 500,
    unexpected: true,
    body: build(500, ErrorCode.INTERNAL, 'Internal server error', ctx),
  };
}
