import { BadRequestException, Injectable } from '@nestjs/common';
import { ClientSession } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { objectId } from '../../common/persistence/resource.repository';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import { TransactionService } from '../../infrastructure/database/transaction.service';
import {
  CreateOrderAttachmentDto,
  CreateOrderDto,
  CreateRoomDto,
  UpdateOrderAttachmentDto,
  UpdateOrderDto,
  UpdateRoomDto,
} from './dto/orders.dto';
import {
  OrderAttachmentRepository,
  OrderRepository,
  OrderStageHistoryRepository,
  RoomRepository,
} from './orders.repository';

@Injectable()
export class OrderService {
  constructor(
    readonly repository: OrderRepository,
    private readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateOrderDto, session?: ClientSession, leadId?: string) {
    await this.references.check(data, { customerId: 'Customer', managerId: 'User' }, session);
    return this.repository.create(
      { ...data, number: `ST-${randomUUID().toUpperCase()}`, ...(leadId ? { leadId } : {}) },
      session,
    );
  }
  async update(id: string, data: UpdateOrderDto) {
    // Ownership/source are immutable once an order is created.
    if (data.customerId !== undefined || data.source !== undefined)
      throw new BadRequestException('customerId and source cannot be changed');
    await this.references.check(data, { managerId: 'User' });
    return this.repository.update(id, data, undefined, {
      stage: { $nin: ['completed', 'cancelled'] },
    });
  }
}
@Injectable()
export class RoomService {
  constructor(
    readonly repository: RoomRepository,
    private readonly orders: OrderService,
    private readonly transactions: TransactionService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  createForOrder(orderId: string, data: CreateRoomDto) {
    return this.transactions.run(async (session) => {
      const order = await this.orders.repository.get(orderId, session);
      if (!['new', 'measured'].includes(order.stage))
        throw new BadRequestException('Rooms can only be added before approval');
      await this.orders.repository.model.updateOne(
        { _id: order._id },
        { $inc: { workflowRevision: 1 } },
        { session },
      );
      return this.repository.create({ ...data, orderId }, session);
    });
  }
  update(id: string, data: UpdateRoomDto) {
    return this.transactions.run(async (session) => {
      const room = await this.repository.get(id, session);
      const order = await this.orders.repository.get(room.orderId.toString(), session);
      if (!['new', 'measured'].includes(order.stage))
        throw new BadRequestException('Rooms are locked after approval');
      await this.orders.repository.model.updateOne(
        { _id: order._id },
        { $inc: { workflowRevision: 1 } },
        { session },
      );
      return this.repository.update(id, data, session);
    });
  }
  async listForOrder(orderId: string, query: ResourceQueryDto) {
    await this.orders.get(orderId);
    return this.repository.list(query, { orderId: objectId(orderId) });
  }
}
@Injectable()
export class OrderStageHistoryService {
  constructor(readonly repository: OrderStageHistoryRepository) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
}
@Injectable()
export class OrderAttachmentService {
  constructor(
    readonly repository: OrderAttachmentRepository,
    private readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async createForOrder(orderId: string, data: CreateOrderAttachmentDto, uploadedBy: string) {
    await this.references.check(
      { ...data, orderId },
      { orderId: 'Order', mediaFileId: 'MediaFile' },
    );
    return this.repository.create({ ...data, orderId, uploadedBy });
  }
  async update(id: string, data: UpdateOrderAttachmentDto) {
    await this.references.check(data, { mediaFileId: 'MediaFile' });
    return this.repository.update(id, data);
  }
}
