import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { hashPassword } from '../../common/security/password';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { UserRepository } from './users.repository';

@Injectable()
export class UsersService implements OnApplicationBootstrap {
  constructor(readonly repository: UserRepository) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateUserDto) {
    const { password, ...fields } = data;
    return this.repository.create({ ...fields, passwordHash: await hashPassword(password) });
  }
  async update(id: string, data: UpdateUserDto) {
    const { password, ...fields } = data;
    return this.repository.updateAccount(
      id,
      {
        ...fields,
        ...(password ? { passwordHash: await hashPassword(password) } : {}),
      },
      password !== undefined || data.isActive === false,
    );
  }
  async onApplicationBootstrap(): Promise<void> {
    // Explicit, idempotent bootstrap; no public registration endpoint.
    const { BOOTSTRAP_ADMIN_EMAIL: email, BOOTSTRAP_ADMIN_PASSWORD: password } = process.env;
    if (!email && !password) return;
    if (!email || !password || password.length < 12)
      throw new Error(
        'Set a valid BOOTSTRAP_ADMIN_EMAIL and a BOOTSTRAP_ADMIN_PASSWORD of at least 12 characters',
      );
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized))
      throw new Error('Invalid BOOTSTRAP_ADMIN_EMAIL');
    await this.repository.model.init();
    await this.repository.model.updateOne(
      { email: normalized },
      {
        $setOnInsert: {
          email: normalized,
          displayName: 'Administrator',
          role: 'admin',
          isActive: true,
          passwordHash: await hashPassword(password),
        },
      },
      { upsert: true, runValidators: true },
    );
  }
}
