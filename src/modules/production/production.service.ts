import { BadRequestException, Injectable } from '@nestjs/common';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import { RoomMeasurementRepository } from '../measurements/measurements.repository';
import { OrderRepository, RoomRepository } from '../orders/orders.repository';
import { CreateProductionJobDto, UpdateProductionJobDto } from './dto/production.dto';
import { ProductionJobRepository } from './production.repository';
@Injectable()
export class ProductionJobService {
  constructor(
    readonly repository: ProductionJobRepository,
    private readonly references: ReferenceService,
    private readonly measurements: RoomMeasurementRepository,
    private readonly rooms: RoomRepository,
    private readonly orders: OrderRepository,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateProductionJobDto) {
    await this.references.check(data, {
      orderId: 'Order',
      roomMeasurementId: 'RoomMeasurement',
      materialId: 'Material',
      assignedTo: 'Employee',
    });
    const order = await this.orders.get(data.orderId);
    if (!['approved', 'production', 'installation'].includes(order.stage))
      throw new BadRequestException('Order must be approved before production');
    if (!Number(data.plannedAreaM2)) throw new BadRequestException('Planned area must be positive');
    const measurement = await this.measurements.get(data.roomMeasurementId);
    const room = await this.rooms.get(measurement.roomId.toString());
    if (room.orderId.toString() !== data.orderId)
      throw new BadRequestException('Measurement belongs to another order');
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateProductionJobDto) {
    if (data.orderId || data.roomMeasurementId || data.materialId || data.plannedAreaM2)
      throw new BadRequestException('Production specification is immutable; create another job');
    await this.references.check(data, { assignedTo: 'Employee' });
    return this.repository.update(id, data, undefined, {
      status: { $nin: ['ready', 'cancelled'] },
    });
  }
  async changeStatus(id: string, status: string) {
    const job = await this.get(id);
    const allowed: Record<string, string[]> = {
      queued: ['cutting', 'cancelled'],
      cutting: ['welding', 'cancelled'],
      welding: ['cancelled'],
    };
    if (!allowed[job.status]?.includes(status))
      throw new BadRequestException('Invalid production status transition');
    return this.repository.update(
      id,
      { status, ...(status === 'cutting' ? { startedAt: new Date() } : {}) },
      undefined,
      { status: job.status },
    );
  }
}
