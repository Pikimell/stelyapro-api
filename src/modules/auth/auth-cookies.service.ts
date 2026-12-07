import { Inject, Injectable } from '@nestjs/common';
import type { Response } from 'express';
import {
  ACCESS_COOKIE,
  ACCESS_COOKIE_PATH,
  AUTH_CONFIG,
  AuthConfig,
  cookieOptions,
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
} from './auth.config';
import { TokenPair } from './auth.service';

@Injectable()
export class AuthCookiesService {
  constructor(@Inject(AUTH_CONFIG) private readonly config: AuthConfig) {}
  noStore(response: Response): void {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Pragma', 'no-cache');
  }
  set(response: Response, pair: TokenPair): void {
    this.noStore(response);
    response.cookie(ACCESS_COOKIE, pair.accessToken, {
      ...cookieOptions(this.config, ACCESS_COOKIE_PATH),
      maxAge: pair.expiresIn * 1000,
    });
    response.cookie(REFRESH_COOKIE, pair.refreshToken, {
      ...cookieOptions(this.config, REFRESH_COOKIE_PATH),
      maxAge: pair.refreshExpiresIn * 1000,
    });
  }
  clear(response: Response): void {
    this.noStore(response);
    response.clearCookie(ACCESS_COOKIE, cookieOptions(this.config, ACCESS_COOKIE_PATH));
    response.clearCookie(REFRESH_COOKIE, cookieOptions(this.config, REFRESH_COOKIE_PATH));
  }
  body(pair: TokenPair) {
    // Access token stays in JSON for existing Bearer API clients; refresh never does.
    return {
      accessToken: pair.accessToken,
      tokenType: pair.tokenType,
      expiresIn: pair.expiresIn,
      refreshExpiresIn: pair.refreshExpiresIn,
    };
  }
}
