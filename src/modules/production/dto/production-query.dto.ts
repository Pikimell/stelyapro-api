import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListProductionJobQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) orderId?: string;
  @Field('id', { optional: true }) materialId?: string;
  @Field('enum', { optional: true, values: ['queued', 'cutting', 'welding', 'ready', 'cancelled'] })
  status?: string;
}
