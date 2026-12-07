import { PartialType } from '@nestjs/swagger';
import { Field } from '../../../common/validation/fields';

export class CreateEmployeeDto {
  @Field('id', { optional: true }) userId?: string;
  @Field('string') name!: string;
  @Field('string', { max: 40 }) phone!: string;
  @Field('string') position!: string;
  @Field('boolean', { optional: true }) isActive?: boolean;
}
export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto, {
  skipNullProperties: false,
}) {}

export class CreateTeamDto {
  @Field('string') name!: string;
  @Field('id', { optional: true }) leaderId?: string;
  @Field('boolean', { optional: true }) isActive?: boolean;
}
export class UpdateTeamDto extends PartialType(CreateTeamDto, { skipNullProperties: false }) {}

export class CreateTeamMemberDto {
  @Field('id') employeeId!: string;
  @Field('date') joinedAt!: string;
}
export class UpdateTeamMemberDto extends PartialType(CreateTeamMemberDto, {
  skipNullProperties: false,
}) {}

export class LeaveTeamDto {
  @Field('date') leftAt!: string;
}
