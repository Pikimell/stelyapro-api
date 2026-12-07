import { PartialType } from '@nestjs/swagger';
import { Field } from '../../../common/validation/fields';

export class CreateProductionJobDto {
  @Field('id') orderId!: string;
  @Field('id') roomMeasurementId!: string;
  @Field('id') materialId!: string;
  @Field('id', { optional: true }) assignedTo?: string;
  @Field('decimal') plannedAreaM2!: string;
  @Field('string', { optional: true }) notes?: string;
}
export class UpdateProductionJobDto extends PartialType(CreateProductionJobDto, {
  skipNullProperties: false,
}) {}

export class CompleteProductionJobDto {
  @Field('decimal') actualAreaM2!: string;
}
export class ProductionStatusDto {
  @Field('enum', { values: ['cutting', 'welding', 'cancelled'] }) status!: string;
}
