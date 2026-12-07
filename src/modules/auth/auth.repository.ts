import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model } from 'mongoose';
import { UserRepository } from '../users/users.repository';
import { AuthSession } from './schemas/auth-session.schema';
import { RefreshCredential } from './schemas/refresh-credential.schema';

@Injectable()
export class AuthRepository {
  constructor(
    private readonly users: UserRepository,
    @InjectModel(AuthSession.name) readonly sessions: Model<AuthSession>,
    @InjectModel(RefreshCredential.name) readonly credentials: Model<RefreshCredential>,
  ) {}
  findCredentials(email: string) {
    return this.users.model
      .findOne({ email, isActive: true })
      .select('+passwordHash +authVersion')
      .exec();
  }
  findUser(id: string, session?: ClientSession, password = false) {
    const query = this.users.model
      .findById(id)
      .select('+authVersion')
      .session(session ?? null);
    if (password) query.select('+passwordHash');
    return query.exec();
  }
}
