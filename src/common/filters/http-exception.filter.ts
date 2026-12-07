import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { Error as MongooseError } from 'mongoose';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);
  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    let status = 500;
    let message: unknown = 'Internal server error';
    if (error instanceof HttpException) {
      status = error.getStatus();
      const body = error.getResponse();
      message = typeof body === 'string' ? body : ((body as { message?: unknown }).message ?? body);
    } else if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    ) {
      status = 409;
      message = 'A resource with these unique fields already exists';
    } else if (
      error instanceof MongooseError.ValidationError ||
      error instanceof MongooseError.CastError
    ) {
      status = 400;
      message = 'Invalid resource data';
    }
    if (status === 500) this.logger.error(error instanceof Error ? error.stack : String(error));
    response.status(status).json({ statusCode: status, message });
  }
}
