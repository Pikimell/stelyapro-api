import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EstimatesModule } from '../estimates/estimates.module';
import { OrdersModule } from '../orders/orders.module';
import { OrderPaymentsController, PaymentController } from './payments.controller';
import { PaymentRepository } from './payments.repository';
import { PaymentService } from './payments.service';
import { Payment, PaymentSchema } from './schemas/payment.schema';

@Module({
  imports: [
    OrdersModule,
    EstimatesModule,
    MongooseModule.forFeature([{ name: Payment.name, schema: PaymentSchema }]),
  ],
  controllers: [OrderPaymentsController, PaymentController],
  providers: [PaymentService, PaymentRepository],
  exports: [PaymentService, PaymentRepository],
})
export class PaymentsModule {}
