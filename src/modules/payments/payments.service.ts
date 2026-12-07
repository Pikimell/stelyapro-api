import { BadRequestException, Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { ClientSession } from 'mongoose';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { objectId } from '../../common/persistence/resource.repository';
import { decimal, money } from '../../common/types/money.type';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import { TransactionService } from '../../infrastructure/database/transaction.service';
import { EstimateRepository } from '../estimates/estimates.repository';
import { OrderRepository } from '../orders/orders.repository';
import { CreatePaymentDto } from './dto/payments.dto';
import { PaymentRepository } from './payments.repository';
@Injectable()
export class PaymentService {
  constructor(
    readonly repository: PaymentRepository,
    private readonly references: ReferenceService,
    private readonly transactions: TransactionService,
    private readonly orders: OrderRepository,
    private readonly estimates: EstimateRepository,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async balance(orderId: string, session?: ClientSession) {
    const order = await this.orders.get(orderId, session);
    const estimate = await this.estimates.model
      .findOne({ orderId: order._id, status: 'accepted' })
      .session(session ?? null);
    const payments = await this.repository.model
      .find({ orderId: order._id, status: 'completed' })
      .session(session ?? null);
    const paid = payments.reduce(
      (sum, payment) => sum.plus(decimal(payment.amount).mul(payment.type === 'refund' ? -1 : 1)),
      new Decimal(0),
    );
    const total = estimate ? decimal(estimate.totalAmount) : new Decimal(0);
    return {
      orderId,
      currency: 'UAH',
      acceptedTotal: money(total),
      paidAmount: money(paid),
      debtAmount: money(Decimal.max(0, total.minus(paid))),
      overpaidAmount: money(Decimal.max(0, paid.minus(total))),
      hasAcceptedEstimate: !!estimate,
    };
  }
  async listForOrder(orderId: string, query: ResourceQueryDto) {
    await this.orders.get(orderId);
    return this.repository.list(query, { orderId: objectId(orderId) });
  }
  create(data: CreatePaymentDto) {
    if (!new Decimal(money(data.amount)).isPositive())
      throw new BadRequestException('Amount must be at least 0.01');
    return this.transactions.run(async (session) => {
      await this.references.check(data, { orderId: 'Order' }, session);
      await this.orders.model.updateOne(
        { _id: objectId(data.orderId) },
        { $inc: { financialRevision: 1 } },
        { session },
      );
      if (data.type === 'refund' && data.status === 'completed') {
        const balance = await this.balance(data.orderId, session);
        if (new Decimal(balance.paidAmount).lt(money(data.amount)))
          throw new BadRequestException('Refund exceeds successful net payments');
      }
      return this.repository.create(
        {
          ...data,
          amount: money(data.amount),
          ...(data.status === 'completed' ? { paidAt: data.paidAt ?? new Date() } : {}),
        },
        session,
      );
    });
  }
  changeStatus(id: string, status: string) {
    return this.transactions.run(async (session) => {
      const payment = await this.repository.get(id, session);
      if (payment.status !== 'pending')
        throw new BadRequestException('Only pending payments may change status');
      await this.orders.model.updateOne(
        { _id: payment.orderId },
        { $inc: { financialRevision: 1 } },
        { session },
      );
      if (payment.type === 'refund' && status === 'completed') {
        const balance = await this.balance(payment.orderId.toString(), session);
        if (new Decimal(balance.paidAmount).lt(decimal(payment.amount)))
          throw new BadRequestException('Refund exceeds successful net payments');
      }
      return this.repository.update(
        id,
        { status, ...(status === 'completed' ? { paidAt: new Date() } : {}) },
        session,
        { status: 'pending' },
      );
    });
  }
}
