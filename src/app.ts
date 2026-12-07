import { NestApplicationOptions } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import 'reflect-metadata';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { SerializeInterceptor } from './common/interceptors/serialize.interceptor';
import { setupSwagger } from './config/swagger.config';
import { createValidationPipe } from './config/validation.config';
import { AUTH_CONFIG, AuthConfig } from './modules/auth/auth.config';

export async function createApp(options: NestApplicationOptions = {}) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, options);
  app.use(cookieParser());
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new SerializeInterceptor());
  const auth = app.get<AuthConfig>(AUTH_CONFIG);
  if (auth.origins.length)
    app.enableCors({ origin: auth.origins, credentials: true, exposedHeaders: ['Retry-After'] });
  setupSwagger(app);
  return app;
}
