import 'reflect-metadata';
import fs from 'fs';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  const port = config.getOrThrow<number>('port');
  const uploadDir = config.getOrThrow<string>('uploadDir');

  fs.mkdirSync(uploadDir, { recursive: true });

  app.setGlobalPrefix('api');
  app.enableCors({ origin: config.getOrThrow<string>('clientOrigin') });
  app.useStaticAssets(uploadDir, { prefix: '/uploads/' });
  app.enableShutdownHooks();

  await app.listen(port);
  console.log(`API запущен: http://localhost:${port}/api`);
}

void bootstrap();
