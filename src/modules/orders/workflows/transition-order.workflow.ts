import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { TransactionService } from '../../../infrastructure/database/transaction.service';
import { TransitionOrderDto } from '../dto/orders.dto';
import { OrderRepository, OrderStageHistoryRepository } from '../orders.repository';

const NEXT: Record<string, string[]> = {
  new: ['measured', 'cancelled'],
  measured: ['approved', 'cancelled'],
  approved: ['production', 'cancelled'],
  production: ['installation', 'cancelled'],
  installation: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};
@Injectable()
export class TransitionOrderWorkflow {
  constructor(
    private readonly orders: OrderRepository,
    private readonly history: OrderStageHistoryRepository,
    private readonly transactions: TransactionService,
    @InjectConnection() private readonly connection: Connection,
  ) {}
  execute(id: string, data: TransitionOrderDto, changedBy: string) {
    return this.transactions.run(async (session) => {
      const order = await this.orders.get(id, session);
      if (!NEXT[order.stage]?.includes(data.toStage))
        throw new BadRequestException('Invalid order stage transition');
      if (
        data.toStage === 'approved' &&
        !(await this.connection
          .model('Estimate')
          .exists({ orderId: order._id, status: 'accepted' })
          .session(session))
      )
        throw new BadRequestException('Accept an estimate before approval');
      if (data.toStage === 'measured') {
        const rooms = await this.connection
          .model('Room')
          .find({ orderId: order._id })
          .session(session);
        if (!rooms.length) throw new BadRequestException('At least one measured room is required');
        for (const room of rooms)
          if (
            !(await this.connection
              .model('RoomMeasurement')
              .exists({ roomId: room._id })
              .session(session))
          )
            throw new BadRequestException('Every room must have a measurement');
      }
      await this.history.create(
        {
          orderId: id,
          fromStage: order.stage,
          toStage: data.toStage,
          changedBy,
          reason: data.reason,
        },
        session,
      );
      return this.orders.update(
        id,
        {
          stage: data.toStage,
          ...(data.toStage === 'completed' ? { completedAt: new Date() } : {}),
          ...(data.toStage === 'cancelled' ? { cancelledAt: new Date() } : {}),
        },
        session,
        { stage: order.stage },
      );
    });
  }
}
