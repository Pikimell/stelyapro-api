import { BadRequestException, Injectable } from '@nestjs/common';
import { TransactionService } from '../../../infrastructure/database/transaction.service';
import { OrderRepository } from '../../orders/orders.repository';
import { EstimateRepository } from '../estimates.repository';
@Injectable()
export class AcceptEstimateWorkflow {
  constructor(
    private readonly transactions: TransactionService,
    private readonly estimates: EstimateRepository,
    private readonly orders: OrderRepository,
  ) {}
  execute(id: string) {
    return this.transactions.run(async (session) => {
      const estimate = await this.estimates.get(id, session);
      if (estimate.status === 'accepted') return estimate;
      if (!['draft', 'sent'].includes(estimate.status) || !estimate.items.length)
        throw new BadRequestException('Estimate cannot be accepted');
      if (estimate.validUntil && estimate.validUntil.getTime() < Date.now())
        throw new BadRequestException('Estimate has expired');
      const order = await this.orders.get(estimate.orderId.toString(), session);
      if (['completed', 'cancelled'].includes(order.stage))
        throw new BadRequestException('Order is closed');
      await this.orders.model.updateOne(
        { _id: order._id },
        { $inc: { workflowRevision: 1 } },
        { session },
      );
      await this.estimates.model.updateMany(
        { orderId: order._id, status: 'accepted' },
        { $set: { status: 'superseded' } },
        { session },
      );
      return this.estimates.update(id, { status: 'accepted', acceptedAt: new Date() }, session, {
        status: estimate.status,
      });
    });
  }
}
