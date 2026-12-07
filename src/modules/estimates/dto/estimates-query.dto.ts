import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListEstimateQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) orderId?: string;
  @Field('enum', {
    optional: true,
    values: ['draft', 'sent', 'accepted', 'rejected', 'superseded'],
  })
  status?: string;
}
