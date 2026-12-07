import { BadRequestException, Injectable } from '@nestjs/common';
import { decimal } from '../../../common/types/money.type';
import { TransactionService } from '../../../infrastructure/database/transaction.service';
import { PostStockMovementWorkflow } from './post-stock-movement.workflow';
@Injectable()
export class ReverseStockMovementWorkflow {
  constructor(
    private readonly transactions: TransactionService,
    private readonly post: PostStockMovementWorkflow,
  ) {}
  execute(id: string, createdBy: string) {
    return this.transactions.run(async (session) => {
      const original = await this.post.movements.get(id, session);
      const existing = await this.post.movements.model
        .findOne({ reversalOf: original._id })
        .session(session);
      if (existing) return existing;
      if (original.status !== 'posted' || original.reversalOf)
        throw new BadRequestException('Only original posted movements can be reversed');
      const reverse = await this.post.movements.create(
        {
          warehouseId: original.warehouseId,
          type: 'adjustment',
          createdBy,
          reversalOf: original._id,
          orderId: original.orderId,
          teamId: original.teamId,
          notes: `Reversal of ${original.id}`,
          items: original.items.map((item) => ({
            materialId: item.materialId,
            unitCost: item.unitCost,
            quantity: decimal(item.quantity)
              .mul(original.type === 'issue' ? 1 : -1)
              .toString(),
          })),
        },
        session,
      );
      const posted = await this.post.inSession(reverse.id, session);
      await this.post.movements.update(id, { status: 'reversed' }, session, { status: 'posted' });
      return posted;
    });
  }
}
