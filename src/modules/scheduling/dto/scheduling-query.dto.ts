import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListAppointmentQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) orderId?: string;
  @Field('enum', { optional: true, values: ['measurement', 'installation', 'service'] })
  type?: string;
  @Field('enum', {
    optional: true,
    values: ['planned', 'en_route', 'in_progress', 'completed', 'cancelled'],
  })
  status?: string;
  @Field('id', { optional: true }) teamId?: string;
  @Field('id', { optional: true }) employeeId?: string;
}
