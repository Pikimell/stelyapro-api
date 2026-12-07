import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { User } from './schemas/user.schema';

@Injectable()
export class UserRepository extends ResourceRepository<User> {
  constructor(@InjectModel(User.name) model: Model<User>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'displayName', 'email', 'role'],
      search: ['displayName', 'email'],
      filters: ['isActive'],
    });
  }
}
