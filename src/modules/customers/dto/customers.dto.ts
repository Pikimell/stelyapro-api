import { PartialType } from '@nestjs/swagger';
import { Field } from '../../../common/validation/fields';

export class CreateCustomerDto {
  @Field('enum', { optional: true, values: ['individual', 'company'] }) type?: string;
  @Field('string') name!: string;
  @Field('string', { max: 40 }) phone!: string;
  @Field('email', { optional: true }) email?: string;
  @Field('string', { optional: true }) notes?: string;
}
export class UpdateCustomerDto extends PartialType(CreateCustomerDto, {
  skipNullProperties: false,
}) {}
