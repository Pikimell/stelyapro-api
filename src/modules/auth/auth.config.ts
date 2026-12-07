import type { CookieOptions } from 'express';

export const AUTH_CONFIG = Symbol('AUTH_CONFIG');
export const ACCESS_COOKIE = 'AccessToken';
export const REFRESH_COOKIE = 'RefreshToken';
export const ACCESS_COOKIE_PATH = '/api/v1';
export const REFRESH_COOKIE_PATH = '/api/v1/auth';
export interface AuthConfig {
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
  secure: boolean;
  sameSite: 'lax' | 'strict' | 'none';
  domain?: string;
  origins: string[];
}
function seconds(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max)
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  return value;
}
export function authConfig(): AuthConfig {
  const secureValue = process.env.AUTH_COOKIE_SECURE;
  if (secureValue && !['true', 'false'].includes(secureValue))
    throw new Error('AUTH_COOKIE_SECURE must be true or false');
  const secure = secureValue ? secureValue === 'true' : process.env.NODE_ENV === 'production';
  const sameSite = process.env.AUTH_COOKIE_SAME_SITE || 'lax';
  if (!['lax', 'strict', 'none'].includes(sameSite))
    throw new Error('AUTH_COOKIE_SAME_SITE must be lax, strict or none');
  if (sameSite === 'none' && !secure) throw new Error('SameSite=None requires Secure cookies');
  if (process.env.NODE_ENV === 'production' && !secure)
    throw new Error('Production auth cookies require Secure=true');
  const domain = process.env.AUTH_COOKIE_DOMAIN || undefined;
  if (domain && (!/^\.?[a-z\d.-]+$/i.test(domain) || domain.includes('..')))
    throw new Error('AUTH_COOKIE_DOMAIN must be a hostname without a scheme, port or path');
  const origins =
    process.env.CORS_ORIGINS?.split(',')
      .map((value) => value.trim())
      .filter(Boolean) ?? [];
  for (const origin of origins) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error('CORS_ORIGINS must contain exact HTTP(S) origins');
    }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin)
      throw new Error('CORS_ORIGINS must contain exact HTTP(S) origins without paths or wildcards');
  }
  return {
    accessTtlSeconds: seconds('AUTH_ACCESS_TTL_SECONDS', 900, 60, 3600),
    refreshTtlSeconds: seconds('AUTH_REFRESH_TTL_SECONDS', 2592000, 3600, 7776000),
    secure,
    sameSite: sameSite as AuthConfig['sameSite'],
    domain,
    origins,
  };
}
export function cookieOptions(config: AuthConfig, path: string): CookieOptions {
  return {
    httpOnly: true,
    secure: config.secure,
    sameSite: config.sameSite,
    path,
    ...(config.domain ? { domain: config.domain } : {}),
  };
}
