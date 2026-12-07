import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, ValidateIf, ValidateNested } from 'class-validator';
import { Field } from '../../../common/validation/fields';

export class MaterialComponentDto {
  @Field('id') materialId!: string;
  @Field('decimal') quantityPerUnit!: string;
}
export class ServiceComponentDto {
  @Field('id') serviceId!: string;
  @Field('decimal') quantityPerUnit!: string;
}

export class CreateMaterialCategoryDto {
  @Field('string') name!: string;
}
export class UpdateMaterialCategoryDto extends PartialType(CreateMaterialCategoryDto, {
  skipNullProperties: false,
}) {}

export class CreateMaterialDto {
  @Field('string') sku!: string;
  @Field('string') name!: string;
  @Field('id') categoryId!: string;
  @Field('enum', { values: ['m2', 'm', 'pcs'] }) unit!: string;
  @Field('string', { optional: true }) manufacturer?: string;
  @Field('object', { optional: true }) attributes?: Record<string, unknown>;
  @Field('money', { optional: true }) defaultPurchasePrice?: string;
  @Field('boolean', { optional: true }) isActive?: boolean;
}
export class UpdateMaterialDto extends PartialType(CreateMaterialDto, {
  skipNullProperties: false,
}) {}

export class CreateServiceDto {
  @Field('string') code!: string;
  @Field('string') name!: string;
  @Field('enum', { values: ['m2', 'm', 'pcs'] }) unit!: string;
  @Field('money', { optional: true }) defaultSalePrice?: string;
  @Field('money', { optional: true }) defaultLaborCost?: string;
  @Field('boolean', { optional: true }) isActive?: boolean;
}
export class UpdateServiceDto extends PartialType(CreateServiceDto, {
  skipNullProperties: false,
}) {}

export class CreateCatalogItemDto {
  @Field('string') code!: string;
  @Field('string') name!: string;
  @Field('enum', { values: ['m2', 'm', 'pcs'] }) unit!: string;
  @Field('money') salePrice!: string;
  @Field('enum', { values: ['area', 'perimeter', 'quantity', 'manual'] }) calculationBasis!: string;
  @Field('boolean', { optional: true }) isActive?: boolean;
  @ApiProperty({ type: MaterialComponentDto, isArray: true, maxItems: 200, required: false })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => MaterialComponentDto)
  materials?: MaterialComponentDto[];
  @ApiProperty({ type: ServiceComponentDto, isArray: true, maxItems: 200, required: false })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ServiceComponentDto)
  services?: ServiceComponentDto[];
}
export class UpdateCatalogItemDto extends PartialType(CreateCatalogItemDto, {
  skipNullProperties: false,
}) {}
