import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { RoomMeasurement } from './schemas/room-measurement.schema';

@Injectable()
export class RoomMeasurementRepository extends ResourceRepository<RoomMeasurement> {
  constructor(@InjectModel(RoomMeasurement.name) model: Model<RoomMeasurement>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'version', 'measuredAt', 'areaM2'],
      search: [],
      filters: [],
    });
  }
}
