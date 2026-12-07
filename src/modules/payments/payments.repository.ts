import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { Payment } from './schemas/payment.schema';

@Injectable()
export class PaymentRepository extends ResourceRepository<Payment> {
  constructor(@InjectModel(Payment.name) model: Model<Payment>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'amount', 'paidAt', 'status'],
      search: [],
      filters: ['orderId', 'status', 'type'],
    });
  }
}
