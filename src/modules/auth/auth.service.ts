import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { verifyPassword } from '../../common/security/password';
import { AuthRepository } from './auth.repository';
import { LoginDto } from './dto/auth.dto';
@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly jwt: JwtService,
  ) {}
  async login(data: LoginDto) {
    const user = await this.repository.findCredentials(data.email);
    if (!user || !(await verifyPassword(data.password, user.passwordHash)))
      throw new UnauthorizedException('Invalid credentials');
    return {
      accessToken: await this.jwt.signAsync({ sub: user.id }),
      tokenType: 'Bearer',
      expiresIn: 3600,
    };
  }
}
