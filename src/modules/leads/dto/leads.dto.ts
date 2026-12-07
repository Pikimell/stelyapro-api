import { PartialType } from '@nestjs/swagger';
import { Field } from '../../../common/validation/fields';

export class CreateLeadDto {
  @Field('id', { optional: true }) customerId?: string;
  @Field('string') contactName!: string;
  @Field('string', { max: 40 }) contactPhone!: string;
  @Field('string', { optional: true }) roomDescription?: string;
  @Field('enum', { optional: true, values: ['website', 'phone', 'referral', 'manual', 'other'] })
  source?: string;
  @Field('id', { optional: true }) assignedTo?: string;
  @Field('string', { optional: true }) lostReason?: string;
}
export class UpdateLeadDto extends PartialType(CreateLeadDto, { skipNullProperties: false }) {}

export class ConvertLeadDto {
  @Field('id', { optional: true }) customerId?: string;
  @Field('string') city!: string;
  @Field('string') streetAddress!: string;
  @Field('string', { optional: true }) apartment?: string;
}
export class ChangeLeadStatusDto {
  @Field('enum', { values: ['new', 'contacted', 'qualified', 'lost'] }) status!: string;
  @Field('string', { optional: true }) lostReason?: string;
}
