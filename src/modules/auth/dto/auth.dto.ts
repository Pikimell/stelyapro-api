import { Field } from '../../../common/validation/fields';
export class LoginDto {
  @Field('email') email!: string;
  @Field('string', { max: 128 }) password!: string;
}
