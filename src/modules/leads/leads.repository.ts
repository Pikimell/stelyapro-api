import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { Lead } from './schemas/lead.schema';

@Injectable()
export class LeadRepository extends ResourceRepository<Lead> {
  constructor(@InjectModel(Lead.name) model: Model<Lead>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'contactName', 'status'],
      search: ['contactName', 'contactPhone'],
      filters: ['status', 'customerId'],
    });
  }
}
