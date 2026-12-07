import { PartialType } from '@nestjs/swagger';
import { Field } from '../../../common/validation/fields';

export class CreateEstimateDto {
  @Field('enum', { optional: true, values: ['UAH'] }) currency?: string;
  @Field('money', { optional: true }) discountAmount?: string;
  @Field('date', { optional: true }) validUntil?: string;
}
export class UpdateEstimateDto extends PartialType(CreateEstimateDto, {
  skipNullProperties: false,
}) {}

export class EstimateItemDto {
  @Field('id', { optional: true }) roomId?: string;
  @Field('id', { optional: true }) catalogItemId?: string;
  @Field('string', { optional: true }) name?: string;
  @Field('enum', { optional: true, values: ['m2', 'm', 'pcs'] }) unit?: string;
  @Field('decimal') quantity!: string;
  @Field('money', { optional: true }) unitPrice?: string;
  @Field('money', { optional: true }) unitCost?: string;
  @Field('integer', { optional: true }) sortOrder?: number;
}
export class EstimateStatusDto {
  @Field('enum', { values: ['sent', 'rejected'] }) status!: string;
}
