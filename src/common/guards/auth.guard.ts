import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../../modules/users/users.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (
      this.reflector.getAllAndOverride<boolean>('public', [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;
    const request = context.switchToHttp().getRequest();
    const match = /^Bearer ([^\s]+)$/.exec(request.headers.authorization ?? '');
    if (!match) throw new UnauthorizedException();
    let subject: string;
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(match[1], {
        algorithms: ['HS256'],
        issuer: 'stelyapro-api',
        audience: 'stelyapro-erp',
      });
      subject = payload.sub;
      if (typeof subject !== 'string' || !/^[a-f\d]{24}$/i.test(subject)) throw new Error();
    } catch {
      throw new UnauthorizedException();
    }
    const user = await this.users.repository.model.findById(subject).exec();
    if (!user?.isActive) throw new UnauthorizedException();
    request.user = { id: user.id, role: user.role, email: user.email };
    return true;
  }
}
