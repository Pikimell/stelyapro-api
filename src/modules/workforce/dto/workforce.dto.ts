import { PartialType } from '@nestjs/swagger';
import { Field } from '../../../common/validation/fields';

export class CreateWorkShiftDto {
  @Field('id') employeeId!: string;
  @Field('date') startedAt!: string;
  @Field('string', { optional: true }) notes?: string;
}
export class UpdateWorkShiftDto extends PartialType(CreateWorkShiftDto, {
  skipNullProperties: false,
}) {}

export class CreateWorkLogDto {
  @Field('id') employeeId!: string;
  @Field('id') orderId!: string;
  @Field('id', { optional: true }) appointmentId?: string;
  @Field('id') serviceId!: string;
  @Field('decimal') quantity!: string;
  @Field('date') performedAt!: string;
}
export class UpdateWorkLogDto extends PartialType(CreateWorkLogDto, {
  skipNullProperties: false,
}) {}

export class CloseWorkShiftDto {
  @Field('date') endedAt!: string;
}
