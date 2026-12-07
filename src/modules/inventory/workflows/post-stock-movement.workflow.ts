import { BadRequestException, Injectable } from '@nestjs/common';
import { ClientSession } from 'mongoose';
import { bsonDecimal, decimal } from '../../../common/types/money.type';
import { TransactionService } from '../../../infrastructure/database/transaction.service';
import {
  StockBalanceRepository,
  StockMovementRepository,
  WarehouseRepository,
} from '../inventory.repository';
@Injectable()
export class PostStockMovementWorkflow {
  constructor(
    private readonly transactions: TransactionService,
    readonly movements: StockMovementRepository,
    private readonly balances: StockBalanceRepository,
    private readonly warehouses: WarehouseRepository,
  ) {}
  execute(id: string) {
    return this.transactions.run((session) => this.inSession(id, session));
  }
  async inSession(id: string, session: ClientSession) {
    const movement = await this.movements.get(id, session);
    if (movement.status === 'posted') return movement;
    if (movement.status !== 'draft') throw new BadRequestException('Movement is not draft');
    const warehouse = await this.warehouses.get(movement.warehouseId.toString(), session);
    if (!warehouse.isActive) throw new BadRequestException('Warehouse is inactive');
    for (const item of movement.items) {
      const delta = decimal(item.quantity).mul(movement.type === 'issue' ? -1 : 1);
      const pair = { warehouseId: movement.warehouseId, materialId: item.materialId };
      if (delta.isNegative()) {
        const result = await this.balances.model.updateOne(
          { ...pair, quantity: { $gte: bsonDecimal(delta.abs()) } },
          { $inc: { quantity: bsonDecimal(delta) } },
          { session },
        );
        if (result.modifiedCount !== 1) throw new BadRequestException('Insufficient stock');
      } else {
        await this.balances.model.updateOne(
          pair,
          { $inc: { quantity: bsonDecimal(delta) } },
          { upsert: true, session, setDefaultsOnInsert: false },
        );
      }
    }
    return this.movements.update(id, { status: 'posted', postedAt: new Date() }, session, {
      status: 'draft',
    });
  }
}
