import { BadRequestException, Injectable } from '@nestjs/common';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import { CreateAppointmentDto, UpdateAppointmentDto } from './dto/scheduling.dto';
import { AppointmentRepository } from './scheduling.repository';
@Injectable()
export class AppointmentService {
  constructor(
    readonly repository: AppointmentRepository,
    private readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  private validate(data: {
    startsAt: string | Date;
    endsAt: string | Date;
    teamId?: unknown;
    employeeId?: unknown;
  }) {
    if (new Date(data.endsAt) <= new Date(data.startsAt))
      throw new BadRequestException('endsAt must be after startsAt');
    if (!data.teamId && !data.employeeId)
      throw new BadRequestException('Assign a team or an employee');
  }
  async create(data: CreateAppointmentDto) {
    this.validate(data);
    await this.references.check(data, { orderId: 'Order', teamId: 'Team', employeeId: 'Employee' });
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateAppointmentDto) {
    const previous = await this.get(id);
    if (['completed', 'cancelled'].includes(previous.status))
      throw new BadRequestException('Appointment is closed');
    this.validate({ ...previous.toObject(), ...data });
    await this.references.check(data, { orderId: 'Order', teamId: 'Team', employeeId: 'Employee' });
    const next: Record<string, string[]> = {
      planned: ['en_route', 'in_progress', 'cancelled'],
      en_route: ['in_progress', 'cancelled'],
      in_progress: ['completed', 'cancelled'],
    };
    if (
      data.status &&
      data.status !== previous.status &&
      !next[previous.status]?.includes(data.status)
    )
      throw new BadRequestException('Invalid appointment status transition');
    return this.repository.update(id, data, undefined, { status: previous.status });
  }
}
