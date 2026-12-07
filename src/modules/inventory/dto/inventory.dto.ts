import { ApiProperty, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { Field } from '../../../common/validation/fields';

export class StockItemDto {
  @Field('id') materialId!: string;
  @Field('signedDecimal') quantity!: string;
  @Field('money') unitCost!: string;
}

export class CreateWarehouseDto {
  @Field('string') name!: string;
  @Field('string', { optional: true }) address?: string;
  @Field('boolean', { optional: true }) isActive?: boolean;
}
export class UpdateWarehouseDto extends PartialType(CreateWarehouseDto, {
  skipNullProperties: false,
}) {}

export class CreateStockMovementDto {
  @Field('id') warehouseId!: string;
  @Field('enum', { values: ['receipt', 'issue', 'return', 'adjustment'] }) type!: string;
  @Field('id', { optional: true }) orderId?: string;
  @Field('id', { optional: true }) teamId?: string;
  @Field('string', { optional: true }) notes?: string;
  @ApiProperty({ type: StockItemDto, minItems: 1, isArray: true, maxItems: 200, required: true })
  @IsArray()
  @ArrayMaxSize(200)
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => StockItemDto)
  items!: StockItemDto[];
}
export class UpdateStockMovementDto extends PartialType(CreateStockMovementDto, {
  skipNullProperties: false,
}) {}

export class CreateStockBalanceDto {
  @Field('id') warehouseId!: string;
  @Field('id') materialId!: string;
  @Field('decimal', { optional: true }) quantity?: string;
}
export class UpdateStockBalanceDto extends PartialType(CreateStockBalanceDto, {
  skipNullProperties: false,
}) {}

export class CreateWarehouseMaterialSettingDto {
  @Field('id') warehouseId!: string;
  @Field('id') materialId!: string;
  @Field('decimal', { optional: true }) minimumQuantity?: string;
}
export class UpdateWarehouseMaterialSettingDto extends PartialType(
  CreateWarehouseMaterialSettingDto,
  { skipNullProperties: false },
) {}
