import { ApiProperty } from '@nestjs/swagger';

export class StockMovementItemResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() materialId!: string;
  @ApiProperty({ description: 'Exact decimal string' }) quantity!: string;
  @ApiProperty({ description: 'Exact decimal string' }) unitCost!: string;
}

export class WarehouseResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) name!: string;
  @ApiProperty({ required: false }) address?: string;
  @ApiProperty({ required: true }) isActive!: boolean;
}

export class StockMovementResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) warehouseId!: string;
  @ApiProperty({ required: true, enum: ['receipt', 'issue', 'return', 'adjustment'] })
  type!: string;
  @ApiProperty({ required: true, enum: ['draft', 'posted', 'reversed'] }) status!: string;
  @ApiProperty({ required: false }) orderId?: string;
  @ApiProperty({ required: false }) teamId?: string;
  @ApiProperty({ required: true }) createdBy!: string;
  @ApiProperty({ required: false, format: 'date-time' }) postedAt?: string;
  @ApiProperty({ required: false }) notes?: string;
  @ApiProperty({ type: [StockMovementItemResponseDto] }) items!: StockMovementItemResponseDto[];
  @ApiProperty({ required: false }) reversalOf?: string;
}

export class StockBalanceResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) warehouseId!: string;
  @ApiProperty({ required: true }) materialId!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) quantity!: string;
}

export class WarehouseMaterialSettingResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) warehouseId!: string;
  @ApiProperty({ required: true }) materialId!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) minimumQuantity!: string;
}
