import { randomUUID } from 'node:crypto';
import { type IncomingMessage, type ServerResponse } from 'node:http';
import { Module } from '@nestjs/common';
import { REQUEST_ID_HEADER } from '@servo/contracts';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import { AppConfig } from '@/core/config/app-config';

const REQUEST_ID_PATTERN = /^[\w.-]{8,128}$/;

/** Reuses a well-formed incoming `x-request-id`, otherwise generates one; echoes it back. */
export function requestId(req: IncomingMessage, res: ServerResponse): string {
  const incoming = req.headers[REQUEST_ID_HEADER];
  const id =
    typeof incoming === 'string' && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
  res.setHeader(REQUEST_ID_HEADER, id);
  return id;
}

/** Never log credentials, cookies or secrets. */
export const REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-csrf-token"]',
  'res.headers["set-cookie"]',
  '*.password',
  '*.currentPassword',
  '*.newPassword',
  '*.pin',
  '*.token',
  '*.refreshToken',
  '*.accessToken',
];

@Module({
  imports: [
    PinoLoggerModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({
        pinoHttp: {
          level: config.env.LOG_LEVEL,
          genReqId: requestId,
          redact: { paths: REDACT_PATHS, censor: '[redacted]' },
          customLogLevel: (_req, res, error) =>
            error || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
          autoLogging: { ignore: (req) => (req.url ?? '').startsWith('/health') },
          ...(config.isProduction || config.isTest
            ? {}
            : {
                transport: {
                  target: 'pino-pretty',
                  options: { singleLine: true, translateTime: 'SYS:HH:MM:ss.l' },
                },
              }),
        },
      }),
    }),
  ],
})
export class LoggerModule {}
