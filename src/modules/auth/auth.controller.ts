import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CurrentUser, CurrentUserData } from '../../common/decorators/current-user.decorator';
import { Public, Roles, ROLES } from '../../common/decorators/roles.decorator';
import { bearerToken } from '../../common/guards/auth.guard';
import { ACCESS_COOKIE, REFRESH_COOKIE } from './auth.config';
import { AuthCookiesService } from './auth-cookies.service';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/auth.dto';

@ApiTags('auth')
@Controller('api/v1/auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly cookies: AuthCookiesService,
  ) {}
  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Sign in and create a cookie session',
    description:
      'Sets HttpOnly AccessToken and RefreshToken cookies. Access token is also returned for Bearer clients; refresh token is cookie-only.',
  })
  async login(@Body() data: LoginDto, @Res({ passthrough: true }) response: Response) {
    this.cookies.noStore(response);
    const pair = await this.auth.login(data);
    this.cookies.set(response, pair);
    return this.cookies.body(pair);
  }
  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Rotate the refresh cookie and issue new access',
    description:
      'Reads RefreshToken cookie even when AccessToken expired. One-use rotation; replay revokes the entire login session. Session lifetime is fixed from login.',
  })
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.cookies.noStore(response);
    try {
      const pair = await this.auth.refresh(request.cookies?.[REFRESH_COOKIE]);
      this.cookies.set(response, pair);
      return this.cookies.body(pair);
    } catch (error) {
      if (error instanceof UnauthorizedException) this.cookies.clear(response);
      throw error;
    }
  }
  @Public()
  @Post('logout')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Revoke the current session and clear cookies',
    description:
      'Idempotent. Accepts refresh cookie or a signed access cookie/Bearer token, including an expired access token. Revoked sessions can no longer access ERP routes.',
  })
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.cookies.noStore(response);
    await this.auth.logout(request.cookies?.[REFRESH_COOKIE], [
      request.cookies?.[ACCESS_COOKIE],
      bearerToken(request.headers.authorization),
    ]);
    this.cookies.clear(response);
    return { message: 'Logged out' };
  }
  @Get('me')
  @Roles(...ROLES)
  @ApiBearerAuth()
  me(@CurrentUser() user: CurrentUserData, @Res({ passthrough: true }) response: Response) {
    this.cookies.noStore(response);
    return user;
  }
}
