import { PartialType } from '@nestjs/swagger';
import { Field } from '../../../common/validation/fields';

export class CreateAppointmentDto {
  @Field('id') orderId!: string;
  @Field('enum', { values: ['measurement', 'installation', 'service'] }) type!: string;
  @Field('date') startsAt!: string;
  @Field('date') endsAt!: string;
  @Field('enum', {
    optional: true,
    values: ['planned', 'en_route', 'in_progress', 'completed', 'cancelled'],
  })
  status?: string;
  @Field('id', { optional: true }) teamId?: string;
  @Field('id', { optional: true }) employeeId?: string;
  @Field('string', { optional: true }) notes?: string;
}
export class UpdateAppointmentDto extends PartialType(CreateAppointmentDto, {
  skipNullProperties: false,
}) {}
