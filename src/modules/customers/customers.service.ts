import { Injectable } from '@nestjs/common';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import { CustomerRepository } from './customers.repository';
import { CreateCustomerDto, UpdateCustomerDto } from './dto/customers.dto';

@Injectable()
export class CustomerService {
  constructor(
    readonly repository: CustomerRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateCustomerDto) {
    await this.references.check(data, {});
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateCustomerDto) {
    await this.references.check(data, {});
    return this.repository.update(id, data);
  }
}
