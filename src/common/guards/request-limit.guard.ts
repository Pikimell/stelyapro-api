import {
  CanActivate,
  ExecutionContext,
  HttpException,
  Injectable,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Request, Response } from 'express';
import { Connection } from 'mongoose';
import { createHash } from 'node:crypto';

/** Mongo-backed fixed-window limits are shared across Lambda instances. */
@Injectable()
export class RequestLimitGuard implements CanActivate, OnApplicationBootstrap {
  constructor(@InjectConnection() private readonly connection: Connection) {}
  async onApplicationBootstrap() {
    await this.connection
      .collection('request_limits')
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  }
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const path = request.path.replace(/\/+/g, '/').replace(/\/$/, '').toLowerCase();
    const isLogin = path === '/api/v1/auth/login';
    const isPublic = path.startsWith('/api/v1/public/');
    const isRefresh = path === '/api/v1/auth/refresh';
    const isLogout = path === '/api/v1/auth/logout';
    if (!isLogin && !isPublic && !isRefresh && !isLogout) return true;
    const category = isLogin ? 'login' : isRefresh ? 'refresh' : isLogout ? 'logout' : 'public';
    const window = Math.floor(Date.now() / 60000);
    const key = createHash('sha256').update(`${category}:${request.ip}:${window}`).digest('hex');
    const collection = this.connection.db!.collection<{
      _id: string;
      count: number;
      expiresAt: Date;
    }>('request_limits');
    const result = await collection.findOneAndUpdate(
      { _id: key },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 2) * 60000) } },
      { upsert: true, returnDocument: 'after' },
    );
    if (result && result.count > (isLogin ? 10 : 60)) {
      context
        .switchToHttp()
        .getResponse<Response>()
        .setHeader('Retry-After', String(60 - (Math.floor(Date.now() / 1000) % 60)));
      throw new HttpException('Too many requests; retry after the current minute', 429);
    }
    return true;
  }
}
