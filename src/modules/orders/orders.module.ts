import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  NestedOrdersController,
  OrderAttachmentController,
  OrderController,
  OrderStageHistoryController,
  RoomController,
} from './orders.controller';
import {
  OrderAttachmentRepository,
  OrderRepository,
  OrderStageHistoryRepository,
  RoomRepository,
} from './orders.repository';
import {
  OrderAttachmentService,
  OrderService,
  OrderStageHistoryService,
  RoomService,
} from './orders.service';
import { OrderAttachment, OrderAttachmentSchema } from './schemas/order-attachment.schema';
import { OrderStageHistory, OrderStageHistorySchema } from './schemas/order-stage-history.schema';
import { Order, OrderSchema } from './schemas/order.schema';
import { Room, RoomSchema } from './schemas/room.schema';
import { TransitionOrderWorkflow } from './workflows/transition-order.workflow';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Order.name, schema: OrderSchema },
      { name: Room.name, schema: RoomSchema },
      { name: OrderStageHistory.name, schema: OrderStageHistorySchema },
      { name: OrderAttachment.name, schema: OrderAttachmentSchema },
    ]),
  ],
  controllers: [
    NestedOrdersController,
    OrderController,
    RoomController,
    OrderStageHistoryController,
    OrderAttachmentController,
  ],
  providers: [
    TransitionOrderWorkflow,
    OrderService,
    RoomService,
    OrderStageHistoryService,
    OrderAttachmentService,
    OrderRepository,
    RoomRepository,
    OrderStageHistoryRepository,
    OrderAttachmentRepository,
  ],
  exports: [
    OrderService,
    RoomService,
    OrderStageHistoryService,
    OrderAttachmentService,
    OrderRepository,
    RoomRepository,
    OrderStageHistoryRepository,
    OrderAttachmentRepository,
  ],
})
export class OrdersModule {}
