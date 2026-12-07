import { Transform } from 'class-transformer';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { Field } from '../../../common/validation/fields';

export class ListEmployeeQueryDto extends PaginationQueryDto {
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @Field('boolean', { optional: true })
  isActive?: boolean;
}

export class ListTeamQueryDto extends PaginationQueryDto {
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @Field('boolean', { optional: true })
  isActive?: boolean;
}

export class ListTeamMemberQueryDto extends PaginationQueryDto {
  @Field('id', { optional: true }) teamId?: string;
  @Field('id', { optional: true }) employeeId?: string;
}
