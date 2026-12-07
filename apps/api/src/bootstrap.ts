import { RequestMethod } from '@nestjs/common';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import { CSRF_HEADER, REQUEST_ID_HEADER } from '@servo/contracts';
import cookieParser from 'cookie-parser';
import basicAuth from 'express-basic-auth';
import helmet from 'helmet';
import { AppConfig } from '@/core/config/app-config';
import { buildOpenApiDocument } from './openapi';

export const API_PREFIX = 'api/v1';
export const BODY_LIMIT = '1mb';

/**
 * HTTP-level setup shared by `main.ts` and the e2e harness
 * (guards, pipes, filters and interceptors are registered in `AppModule`).
 */
export function configureApp(app: NestExpressApplication): void {
  const config = app.get(AppConfig);
  const { env } = config;

  if (env.TRUST_PROXY) app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.enableCors({
    origin: env.CORS_ORIGINS,
    credentials: true,
    allowedHeaders: ['content-type', 'authorization', CSRF_HEADER, REQUEST_ID_HEADER],
    exposedHeaders: [REQUEST_ID_HEADER],
    maxAge: 600,
  });
  app.use(cookieParser());
  app.useBodyParser('json', { limit: BODY_LIMIT });
  app.useBodyParser('urlencoded', { limit: BODY_LIMIT, extended: false });
  app.setGlobalPrefix(API_PREFIX, {
    exclude: [
      { path: 'health', method: RequestMethod.GET },
      { path: 'health/live', method: RequestMethod.GET },
      { path: 'health/ready', method: RequestMethod.GET },
    ],
  });
  app.enableShutdownHooks();

  if (env.SWAGGER_ENABLED) {
    if (env.SWAGGER_USER && env.SWAGGER_PASSWORD) {
      app.use(
        ['/api/docs', '/api/docs-json'],
        basicAuth({ users: { [env.SWAGGER_USER]: env.SWAGGER_PASSWORD }, challenge: true }),
      );
    }
    SwaggerModule.setup('api/docs', app, () => buildOpenApiDocument(app), {
      jsonDocumentUrl: 'api/docs-json',
      swaggerOptions: { withCredentials: true, persistAuthorization: true },
    });
  }
}
