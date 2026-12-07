import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Field } from '../../../common/validation/fields';

export class PortfolioMediaDto {
  @Field('id') mediaFileId!: string;
  @Field('integer', { optional: true }) sortOrder?: number;
  @Field('boolean', { optional: true }) isCover?: boolean;
}

export class CreateCeilingSolutionDto {
  @Field('string') slug!: string;
  @Field('string') title!: string;
  @Field('string') description!: string;
  @Field('string') category!: string;
  @Field('money') startingPrice!: string;
  @Field('enum', { values: ['m2', 'm', 'pcs'] }) priceUnit!: string;
  @ApiProperty({ type: String, isArray: true, maxItems: 200, required: false })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(200)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  features?: string[];
  @Field('boolean', { optional: true }) isPublished?: boolean;
  @Field('integer', { optional: true }) sortOrder?: number;
}
export class UpdateCeilingSolutionDto extends PartialType(CreateCeilingSolutionDto, {
  skipNullProperties: false,
}) {}

export class CreatePortfolioProjectDto {
  @Field('string') title!: string;
  @Field('enum', { values: ['living_room', 'kitchen', 'bedroom', 'bathroom', 'office', 'other'] })
  roomType!: string;
  @Field('decimal') areaM2!: string;
  @Field('money') totalPrice!: string;
  @Field('string') installationDuration!: string;
  @Field('string') description!: string;
  @Field('boolean', { optional: true }) isPublished?: boolean;
  @ApiProperty({ type: PortfolioMediaDto, isArray: true, maxItems: 200, required: false })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => PortfolioMediaDto)
  media?: PortfolioMediaDto[];
}
export class UpdatePortfolioProjectDto extends PartialType(CreatePortfolioProjectDto, {
  skipNullProperties: false,
}) {}

export class CreateTestimonialDto {
  @Field('string') authorName!: string;
  @Field('integer', { min: 1, max: 5 }) rating!: number;
  @Field('string') text!: string;
  @Field('string', { optional: true }) projectDescription?: string;
  @Field('date') reviewedAt!: string;
  @Field('boolean', { optional: true }) isPublished?: boolean;
}
export class UpdateTestimonialDto extends PartialType(CreateTestimonialDto, {
  skipNullProperties: false,
}) {}

export class CreateFaqItemDto {
  @Field('string') question!: string;
  @Field('string') answer!: string;
  @Field('integer', { optional: true }) sortOrder?: number;
  @Field('boolean', { optional: true }) isPublished?: boolean;
}
export class UpdateFaqItemDto extends PartialType(CreateFaqItemDto, {
  skipNullProperties: false,
}) {}
