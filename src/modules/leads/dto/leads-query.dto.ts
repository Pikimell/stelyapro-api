import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListLeadQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) customerId?: string;
  @Field('enum', { optional: true, values: ['new', 'contacted', 'qualified', 'converted', 'lost'] })
  status?: string;
}
