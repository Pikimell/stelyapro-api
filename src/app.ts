import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupSwagger } from './config/swagger.config';
import { createValidationPipe } from './config/validation.config';

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useGlobalPipes(createValidationPipe());
  setupSwagger(app);
  return app;
}
