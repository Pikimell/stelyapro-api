import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { Estimate } from './schemas/estimate.schema';

@Injectable()
export class EstimateRepository extends ResourceRepository<Estimate> {
  constructor(@InjectModel(Estimate.name) model: Model<Estimate>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'version', 'totalAmount', 'status'],
      search: [],
      filters: ['orderId', 'status'],
    });
  }
}
