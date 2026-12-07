import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListWorkShiftQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) employeeId?: string;
}

export class ListWorkLogQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) employeeId?: string;
  @Field('id', { optional: true }) orderId?: string;
}
