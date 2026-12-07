import { ApiProperty, PartialType } from '@nestjs/swagger';
import { MinLength } from 'class-validator';
import { ROLES } from '../../../common/decorators/roles.decorator';
import { Field } from '../../../common/validation/fields';
export class CreateUserDto {
  @Field('email') email!: string;
  @Field('string', { max: 120 }) displayName!: string;
  @Field('enum', { values: ROLES }) role!: string;
  @Field('boolean', { optional: true }) isActive?: boolean;
  @ApiProperty({ minLength: 12 })
  @Field('string', { max: 128 })
  @MinLength(12)
  password!: string;
}
export class UpdateUserDto extends PartialType(CreateUserDto, { skipNullProperties: false }) {}
