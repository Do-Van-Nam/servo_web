import './instrument';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';

/**
 * Standalone BullMQ worker process (`node dist/worker.js`): same modules as the API,
 * no HTTP server. Scale it independently from the API (set RUN_WORKERS=false on the API).
 */
async function bootstrap(): Promise<void> {
  process.env.RUN_WORKERS = 'true';
  const app = await NestFactory.createApplicationContext(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  await app.init();
  app.get(Logger).log('Worker started', 'Worker');
}

void bootstrap();
