import { PartialType } from '@nestjs/swagger';
import { Field } from '../../../common/validation/fields';

export class CreateMediaFileDto {
  @Field('string') mimeType!: string;
  @Field('integer', { min: 1, max: 20 * 1024 * 1024 }) sizeBytes!: number;
  @Field('string') originalName!: string;
}
export class UpdateMediaFileDto extends PartialType(CreateMediaFileDto, {
  skipNullProperties: false,
}) {}
