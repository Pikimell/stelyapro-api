import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { Appointment } from './schemas/appointment.schema';

@Injectable()
export class AppointmentRepository extends ResourceRepository<Appointment> {
  constructor(@InjectModel(Appointment.name) model: Model<Appointment>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'startsAt', 'endsAt', 'status'],
      search: [],
      filters: ['orderId', 'employeeId', 'teamId', 'status', 'type'],
    });
  }
}
