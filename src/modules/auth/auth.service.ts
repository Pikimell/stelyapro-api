import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import { ClientSession, Types } from 'mongoose';
import { CurrentUserData } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/decorators/roles.decorator';
import { verifyPassword } from '../../common/security/password';
import { TransactionService } from '../../infrastructure/database/transaction.service';
import { AUTH_CONFIG, AuthConfig } from './auth.config';
import { AuthRepository } from './auth.repository';
import { LoginDto } from './dto/auth.dto';

interface AccessPayload {
  sub: string;
  sid: string;
  type: 'access';
}
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  refreshExpiresIn: number;
}
const idPattern = /^[a-f\d]{24}$/i;
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
function refreshIdentity(token: string | undefined) {
  if (typeof token !== 'string') return undefined;
  const match = /^([a-f\d]{24})\.([A-Za-z0-9_-]{43})$/i.exec(token);
  return match ? { sessionId: match[1], tokenHash: hash(token) } : undefined;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly jwt: JwtService,
    private readonly transactions: TransactionService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  private async issue(
    userId: string,
    sessionId: string,
    expiresAt: Date,
    session: ClientSession,
  ): Promise<TokenPair> {
    const refreshExpiresIn = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
    if (refreshExpiresIn < 1) throw new UnauthorizedException('Session expired');
    const expiresIn = Math.min(this.config.accessTtlSeconds, refreshExpiresIn);
    const refreshToken = sessionId + '.' + randomBytes(32).toString('base64url');
    const accessToken = await this.jwt.signAsync(
      { sub: userId, sid: sessionId, type: 'access', jti: randomBytes(16).toString('hex') },
      { expiresIn },
    );
    await this.repository.credentials.create(
      [{ sessionId, tokenHash: hash(refreshToken), expiresAt }],
      { session },
    );
    return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn, refreshExpiresIn };
  }

  async login(data: LoginDto): Promise<TokenPair> {
    const verified = await this.repository.findCredentials(data.email);
    if (!verified || !(await verifyPassword(data.password, verified.passwordHash)))
      throw new UnauthorizedException('Invalid credentials');
    return this.transactions.run(async (session) => {
      const user = await this.repository.findUser(verified.id, session, true);
      if (!user?.isActive || user.passwordHash !== verified.passwordHash)
        throw new UnauthorizedException('Invalid credentials');
      const id = new Types.ObjectId();
      const expiresAt = new Date(Date.now() + this.config.refreshTtlSeconds * 1000);
      await this.repository.sessions.create(
        [{ _id: id, userId: user._id, authVersion: user.authVersion ?? 0, expiresAt }],
        { session },
      );
      return this.issue(user.id, id.toString(), expiresAt, session);
    });
  }

  private async accessPayload(token: string, ignoreExpiration = false): Promise<AccessPayload> {
    try {
      const payload = await this.jwt.verifyAsync<AccessPayload>(token, {
        algorithms: ['HS256'],
        issuer: 'stelyapro-api',
        audience: 'stelyapro-erp',
        ignoreExpiration,
      });
      if (
        typeof payload.sub !== 'string' ||
        typeof payload.sid !== 'string' ||
        payload.type !== 'access' ||
        !idPattern.test(payload.sub) ||
        !idPattern.test(payload.sid)
      )
        throw new Error();
      return payload;
    } catch {
      throw new UnauthorizedException();
    }
  }

  async authenticateAccessToken(token: string): Promise<CurrentUserData> {
    const payload = await this.accessPayload(token);
    const user = await this.repository.findUser(payload.sub);
    const session = await this.repository.sessions.findById(payload.sid).exec();
    if (
      !user?.isActive ||
      !session ||
      !session.userId.equals(user._id) ||
      session.revokedAt ||
      session.expiresAt.getTime() <= Date.now() ||
      session.authVersion !== (user.authVersion ?? 0)
    )
      throw new UnauthorizedException();
    return { id: user.id, email: user.email, role: user.role as Role };
  }

  async refresh(token: string | undefined): Promise<TokenPair> {
    const identity = refreshIdentity(token);
    if (!identity) throw new UnauthorizedException('Invalid refresh token');
    const result = await this.transactions.run(async (session) => {
      const credential = await this.repository.credentials.findOne(identity).session(session);
      if (!credential || credential.expiresAt.getTime() <= Date.now()) return undefined;
      const family = await this.repository.sessions.findById(identity.sessionId).session(session);
      if (!family || family.revokedAt || family.expiresAt.getTime() <= Date.now()) return undefined;
      const user = await this.repository.findUser(family.userId.toString(), session);
      if (!user?.isActive || family.authVersion !== (user.authVersion ?? 0)) {
        await this.repository.sessions.updateOne(
          { _id: family._id },
          { $set: { revokedAt: new Date() } },
          { session },
        );
        return undefined;
      }
      if (credential.usedAt) {
        // Commit revocation before returning 401; throwing here would roll it back.
        await this.repository.sessions.updateOne(
          { _id: family._id },
          { $set: { revokedAt: new Date() } },
          { session },
        );
        return undefined;
      }
      await this.repository.credentials.updateOne(
        { _id: credential._id, usedAt: null },
        { $set: { usedAt: new Date() } },
        { session },
      );
      // Serialize rotation against logout and concurrent refresh on this family.
      await this.repository.sessions.updateOne(
        { _id: family._id },
        { $inc: { rotation: 1 } },
        { session },
      );
      return this.issue(user.id, family.id, family.expiresAt, session);
    });
    if (!result) throw new UnauthorizedException('Invalid or expired refresh session');
    return result;
  }

  async logout(
    refreshToken: string | undefined,
    accessTokens: (string | undefined)[],
  ): Promise<void> {
    const ids = new Set<string>();
    const identity = refreshIdentity(refreshToken);
    if (identity && (await this.repository.credentials.exists(identity)))
      ids.add(identity.sessionId);
    for (const token of accessTokens) {
      if (!token) continue;
      try {
        ids.add((await this.accessPayload(token, true)).sid);
      } catch (error) {
        if (!(error instanceof UnauthorizedException)) throw error;
      }
    }
    if (ids.size)
      await this.repository.sessions.updateMany(
        { _id: { $in: [...ids] }, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );
  }
}
