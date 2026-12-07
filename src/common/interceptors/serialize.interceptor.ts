import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Document, Types } from 'mongoose';
import { map } from 'rxjs';

export function serialize(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Types.ObjectId) return value.toHexString();
  if (value instanceof Types.Decimal128) return value.toString();
  if (value instanceof Document) return serialize(value.toObject());
  if (Array.isArray(value)) return value.map(serialize);
  if (value && typeof value === 'object') {
    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      if (
        [
          '__v',
          'passwordHash',
          'authVersion',
          'tokenHash',
          'password',
          'estimateRevision',
          'financialRevision',
          'workflowRevision',
          'measurementRevision',
        ].includes(key)
      )
        continue;
      output[key === '_id' ? 'id' : key] = serialize(item);
    }
    return output;
  }
  return value;
}
@Injectable()
export class SerializeInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler) {
    return next.handle().pipe(map(serialize));
  }
}
