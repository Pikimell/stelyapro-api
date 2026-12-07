import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { OrderAttachment } from './schemas/order-attachment.schema';
import { OrderStageHistory } from './schemas/order-stage-history.schema';
import { Order } from './schemas/order.schema';
import { Room } from './schemas/room.schema';

@Injectable()
export class OrderRepository extends ResourceRepository<Order> {
  constructor(@InjectModel(Order.name) model: Model<Order>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'number', 'stage', 'city'],
      search: ['number', 'city', 'streetAddress'],
      filters: ['stage', 'customerId'],
    });
  }
}

@Injectable()
export class RoomRepository extends ResourceRepository<Room> {
  constructor(@InjectModel(Room.name) model: Model<Room>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'name', 'sortOrder'],
      search: ['name'],
      filters: ['orderId'],
    });
  }
}

@Injectable()
export class OrderStageHistoryRepository extends ResourceRepository<OrderStageHistory> {
  constructor(@InjectModel(OrderStageHistory.name) model: Model<OrderStageHistory>) {
    super(model, { sort: ['createdAt', 'updatedAt', 'orderId'], search: [], filters: ['orderId'] });
  }
}

@Injectable()
export class OrderAttachmentRepository extends ResourceRepository<OrderAttachment> {
  constructor(@InjectModel(OrderAttachment.name) model: Model<OrderAttachment>) {
    super(model, { sort: ['createdAt', 'updatedAt'], search: [], filters: ['orderId'] });
  }
}
