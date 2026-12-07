import { ApiProperty } from '@nestjs/swagger';

export class ProductionJobResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) orderId!: string;
  @ApiProperty({ required: true }) roomMeasurementId!: string;
  @ApiProperty({ required: true }) materialId!: string;
  @ApiProperty({ required: true, enum: ['queued', 'cutting', 'welding', 'ready', 'cancelled'] })
  status!: string;
  @ApiProperty({ required: false }) assignedTo?: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) plannedAreaM2!: string;
  @ApiProperty({ required: false, description: 'Exact decimal string' }) actualAreaM2?: string;
  @ApiProperty({ required: false, format: 'date-time' }) startedAt?: string;
  @ApiProperty({ required: false, format: 'date-time' }) completedAt?: string;
  @ApiProperty({ required: false }) notes?: string;
}
