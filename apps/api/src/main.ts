import './instrument';
import { NestFactory } from '@nestjs/core';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppConfig } from '@/core/config/app-config';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });
  app.useLogger(app.get(Logger));
  configureApp(app);
  const config = app.get(AppConfig);
  await app.listen(config.env.API_PORT, '0.0.0.0');
  app.get(Logger).log(`API listening on ${config.env.API_PUBLIC_URL}`, 'Bootstrap');
}

void bootstrap();
