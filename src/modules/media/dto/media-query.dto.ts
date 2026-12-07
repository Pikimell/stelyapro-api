import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListMediaFileQueryDto extends PaginationQueryDto {
  @Field('enum', { optional: true, values: ['pending', 'ready'] }) status?: string;
}
