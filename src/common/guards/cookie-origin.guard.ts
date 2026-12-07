import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import {
  ACCESS_COOKIE,
  AUTH_CONFIG,
  AuthConfig,
  REFRESH_COOKIE,
} from '../../modules/auth/auth.config';

@Injectable()
export class CookieOriginGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return true;
    const route = request.path.replace(/\/+$/g, '').toLowerCase();
    const isAuth = ['/api/v1/auth/login', '/api/v1/auth/refresh', '/api/v1/auth/logout'].includes(
      route,
    );
    const isPublic = this.reflector.getAllAndOverride<boolean>('public', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic && !isAuth) return true;
    const hasCookies = Boolean(
      request.cookies?.[ACCESS_COOKIE] || request.cookies?.[REFRESH_COOKIE],
    );
    if (!isAuth && !hasCookies) return true;
    const origin = request.headers.origin;
    if (origin) {
      const host = request.get('host');
      const apiOrigin = `${this.config.secure ? 'https' : request.protocol}://${host}`;
      if (origin !== apiOrigin && !this.config.origins.includes(origin))
        throw new ForbiddenException('Origin is not allowed for cookie authentication');
      return true;
    }
    // Custom headers cannot be added by cross-site HTML forms. A browser must
    // preflight them; CORS plus the Origin check above restricts that request.
    if (request.get('X-CSRF-Protection') === '1') return true;
    if (!hasCookies && !request.get('Sec-Fetch-Site')) return true; // Existing non-browser Bearer login clients.
    throw new ForbiddenException(
      'Cookie mutations require an allowed Origin or X-CSRF-Protection: 1',
    );
  }
}
