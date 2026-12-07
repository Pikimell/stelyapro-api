import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { WorkLog } from './schemas/work-log.schema';
import { WorkShift } from './schemas/work-shift.schema';

@Injectable()
export class WorkShiftRepository extends ResourceRepository<WorkShift> {
  constructor(@InjectModel(WorkShift.name) model: Model<WorkShift>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'startedAt', 'endedAt'],
      search: [],
      filters: ['employeeId'],
    });
  }
}

@Injectable()
export class WorkLogRepository extends ResourceRepository<WorkLog> {
  constructor(@InjectModel(WorkLog.name) model: Model<WorkLog>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'performedAt', 'amount'],
      search: [],
      filters: ['orderId', 'employeeId'],
    });
  }
}
