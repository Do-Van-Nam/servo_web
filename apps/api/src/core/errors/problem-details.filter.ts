import { type ArgumentsHost, Catch, type ExceptionFilter, Logger } from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import { type Request, type Response } from 'express';
import { PROBLEM_CONTENT_TYPE, toProblem } from './problem-details';

export const requestIdOf = (req: Request): string | undefined => {
  const id = (req as Request & { id?: unknown }).id;
  return typeof id === 'string' || typeof id === 'number' ? String(id) : undefined;
};

/** Global filter: every error leaves the API as `application/problem+json`. */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ProblemDetails');

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') throw exception;
    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();

    const problem = toProblem(exception, {
      instance: req.originalUrl.split('?')[0],
      requestId: requestIdOf(req),
    });

    if (problem.unexpected) {
      this.logger.error(exception instanceof Error ? exception : String(exception));
      Sentry.captureException(exception);
    }

    if (res.headersSent) {
      res.end();
      return;
    }
    res.status(problem.status).type(PROBLEM_CONTENT_TYPE).json(problem.body);
  }
}
