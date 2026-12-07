import { ApiProperty } from '@nestjs/swagger';

export class EstimateItemResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ required: false }) roomId?: string;
  @ApiProperty({ required: false }) catalogItemId?: string;
  @ApiProperty() name!: string;
  @ApiProperty() unit!: string;
  @ApiProperty({ description: 'Exact decimal string' }) quantity!: string;
  @ApiProperty({ description: 'Exact decimal string' }) unitPrice!: string;
  @ApiProperty({ description: 'Exact decimal string' }) unitCost!: string;
  @ApiProperty({ description: 'Exact decimal string' }) lineTotal!: string;
  @ApiProperty() sortOrder!: number;
}

export class EstimateResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) orderId!: string;
  @ApiProperty({ required: true }) version!: number;
  @ApiProperty({ required: true, enum: ['draft', 'sent', 'accepted', 'rejected', 'superseded'] })
  status!: string;
  @ApiProperty({ required: true, enum: ['UAH'] }) currency!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) subtotal!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) discountAmount!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) totalAmount!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) estimatedCost!: string;
  @ApiProperty({ required: false, format: 'date-time' }) validUntil?: string;
  @ApiProperty({ required: false, format: 'date-time' }) acceptedAt?: string;
  @ApiProperty({ required: true }) createdBy!: string;
  @ApiProperty({ type: [EstimateItemResponseDto] }) items!: EstimateItemResponseDto[];
}
