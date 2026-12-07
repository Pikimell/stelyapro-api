import { Injectable } from '@nestjs/common';
import { UserRepository } from '../users/users.repository';
@Injectable()
export class AuthRepository {
  constructor(private readonly users: UserRepository) {}
  findCredentials(email: string) {
    return this.users.model.findOne({ email, isActive: true }).select('+passwordHash').exec();
  }
}
