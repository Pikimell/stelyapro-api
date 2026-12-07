import { PartialType } from '@nestjs/swagger';
import { Field } from '../../../common/validation/fields';

export class CreatePaymentDto {
  @Field('id') orderId!: string;
  @Field('enum', { optional: true, values: ['payment', 'refund'] }) type?: string;
  @Field('money') amount!: string;
  @Field('enum', { optional: true, values: ['UAH'] }) currency?: string;
  @Field('enum', { values: ['cash', 'bank_transfer', 'card', 'other'] }) method!: string;
  @Field('enum', { optional: true, values: ['pending', 'completed', 'failed', 'cancelled'] })
  status?: string;
  @Field('date', { optional: true }) paidAt?: string;
  @Field('string', { optional: true }) externalReference?: string;
  @Field('string', { optional: true }) notes?: string;
}
export class UpdatePaymentDto extends PartialType(CreatePaymentDto, {
  skipNullProperties: false,
}) {}

export class PaymentStatusDto {
  @Field('enum', { values: ['completed', 'failed', 'cancelled'] }) status!: string;
}
