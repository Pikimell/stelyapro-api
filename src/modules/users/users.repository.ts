import { NotFoundException } from '@nestjs/common';
import { objectId } from '../../common/persistence/resource.repository';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { User } from './schemas/user.schema';

@Injectable()
export class UserRepository extends ResourceRepository<User> {
  async updateAccount(id: string, fields: object, revokeSessions: boolean) {
    const user = await this.model.findByIdAndUpdate(
      objectId(id),
      { $set: fields, ...(revokeSessions ? { $inc: { authVersion: 1 } } : {}) },
      { new: true, runValidators: true },
    );
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  constructor(@InjectModel(User.name) model: Model<User>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'displayName', 'email', 'role'],
      search: ['displayName', 'email'],
      filters: ['isActive'],
    });
  }
}
