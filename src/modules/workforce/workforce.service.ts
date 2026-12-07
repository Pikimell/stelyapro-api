import { BadRequestException, Injectable } from '@nestjs/common';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { decimal, money } from '../../common/types/money.type';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import { ServiceRepository } from '../catalog/catalog.repository';
import { AppointmentRepository } from '../scheduling/scheduling.repository';
import { CreateWorkLogDto, CreateWorkShiftDto } from './dto/workforce.dto';
import { WorkLogRepository, WorkShiftRepository } from './workforce.repository';
@Injectable()
export class WorkShiftService {
  constructor(
    readonly repository: WorkShiftRepository,
    private readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateWorkShiftDto) {
    await this.references.check(data, { employeeId: 'Employee' });
    return this.repository.create(data);
  }
}
@Injectable()
export class WorkLogService {
  constructor(
    readonly repository: WorkLogRepository,
    private readonly references: ReferenceService,
    private readonly services: ServiceRepository,
    private readonly appointments: AppointmentRepository,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateWorkLogDto) {
    await this.references.check(data, {
      employeeId: 'Employee',
      orderId: 'Order',
      appointmentId: 'Appointment',
      serviceId: 'Service',
    });
    if (data.appointmentId) {
      const appointment = await this.appointments.get(data.appointmentId);
      if (appointment.orderId.toString() !== data.orderId)
        throw new BadRequestException('Appointment belongs to another order');
    }
    if (!decimal(data.quantity).isPositive())
      throw new BadRequestException('Quantity must be positive');
    const service = await this.services.get(data.serviceId);
    return this.repository.create({
      ...data,
      rateSnapshot: service.defaultLaborCost,
      amount: money(decimal(service.defaultLaborCost).mul(data.quantity)),
    });
  }
}
