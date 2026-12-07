import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { ProductionJob } from './schemas/production-job.schema';

@Injectable()
export class ProductionJobRepository extends ResourceRepository<ProductionJob> {
  constructor(@InjectModel(ProductionJob.name) model: Model<ProductionJob>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'status', 'plannedAreaM2', 'startedAt'],
      search: [],
      filters: ['orderId', 'status', 'materialId'],
    });
  }
}
