import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListOrderQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) customerId?: string;
  @Field('enum', {
    optional: true,
    values: ['new', 'measured', 'approved', 'production', 'installation', 'completed', 'cancelled'],
  })
  stage?: string;
}

export class ListRoomQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) orderId?: string;
}

export class ListOrderStageHistoryQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) orderId?: string;
}

export class ListOrderAttachmentQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) orderId?: string;
}
