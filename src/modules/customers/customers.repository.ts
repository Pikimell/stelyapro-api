import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { Customer } from './schemas/customer.schema';

@Injectable()
export class CustomerRepository extends ResourceRepository<Customer> {
  constructor(@InjectModel(Customer.name) model: Model<Customer>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'name', 'phone'],
      search: ['name', 'phone', 'email'],
      filters: [],
    });
  }
}
