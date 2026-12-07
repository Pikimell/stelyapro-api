import { ApiProperty } from '@nestjs/swagger';

export class MaterialComponentResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() materialId!: string;
  @ApiProperty({ description: 'Exact decimal string' }) quantityPerUnit!: string;
}
export class ServiceComponentResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() serviceId!: string;
  @ApiProperty({ description: 'Exact decimal string' }) quantityPerUnit!: string;
}

export class MaterialCategoryResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) name!: string;
}

export class MaterialResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) sku!: string;
  @ApiProperty({ required: true }) name!: string;
  @ApiProperty({ required: true }) categoryId!: string;
  @ApiProperty({ required: true, enum: ['m2', 'm', 'pcs'] }) unit!: string;
  @ApiProperty({ required: false }) manufacturer?: string;
  @ApiProperty({ required: false, type: Object, additionalProperties: true }) attributes?: Record<
    string,
    unknown
  >;
  @ApiProperty({ required: true, description: 'Exact decimal string' })
  defaultPurchasePrice!: string;
  @ApiProperty({ required: true }) isActive!: boolean;
}

export class ServiceResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) code!: string;
  @ApiProperty({ required: true }) name!: string;
  @ApiProperty({ required: true, enum: ['m2', 'm', 'pcs'] }) unit!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) defaultSalePrice!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) defaultLaborCost!: string;
  @ApiProperty({ required: true }) isActive!: boolean;
}

export class CatalogItemResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) code!: string;
  @ApiProperty({ required: true }) name!: string;
  @ApiProperty({ required: true, enum: ['m2', 'm', 'pcs'] }) unit!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) salePrice!: string;
  @ApiProperty({ required: true, enum: ['area', 'perimeter', 'quantity', 'manual'] })
  calculationBasis!: string;
  @ApiProperty({ required: true }) isActive!: boolean;
  @ApiProperty({ type: [MaterialComponentResponseDto] }) materials!: MaterialComponentResponseDto[];
  @ApiProperty({ type: [ServiceComponentResponseDto] }) services!: ServiceComponentResponseDto[];
}
