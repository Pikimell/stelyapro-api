import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListPaymentQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) orderId?: string;
  @Field('enum', { optional: true, values: ['payment', 'refund'] }) type?: string;
  @Field('enum', { optional: true, values: ['pending', 'completed', 'failed', 'cancelled'] })
  status?: string;
}
