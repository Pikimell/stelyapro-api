import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { ACCESS_COOKIE } from '../../modules/auth/auth.config';
import { AuthService } from '../../modules/auth/auth.service';

export function bearerToken(header: string | undefined): string | undefined {
  return header ? /^Bearer ([^\s]+)$/.exec(header)?.[1] : undefined;
}
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (
      this.reflector.getAllAndOverride<boolean>('public', [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;
    context.switchToHttp().getResponse<Response>().setHeader('Cache-Control', 'no-store');
    const request = context.switchToHttp().getRequest<Request>();
    // Explicit Authorization wins; a malformed/expired header does not silently
    // switch the request to a different account from ambient cookies.
    const token =
      request.headers.authorization !== undefined
        ? bearerToken(request.headers.authorization)
        : request.cookies?.[ACCESS_COOKIE];
    if (!token || typeof token !== 'string') throw new UnauthorizedException();
    const user = await this.auth.authenticateAccessToken(token);
    Object.assign(request, { user });
    return true;
  }
}
