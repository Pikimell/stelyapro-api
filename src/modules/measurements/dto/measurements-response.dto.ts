import { ApiProperty } from '@nestjs/swagger';

export class RoomMeasurementResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) roomId!: string;
  @ApiProperty({ required: true }) version!: number;
  @ApiProperty({ required: false }) measuredBy?: string;
  @ApiProperty({ required: true, format: 'date-time' }) measuredAt!: string;
  @ApiProperty({ required: true, enum: ['rectangle', 'l_shape', 'polygon'] }) shapeType!: string;
  @ApiProperty({ required: true, type: Object, additionalProperties: true }) geometry!: Record<
    string,
    unknown
  >;
  @ApiProperty({ required: false, type: Object, additionalProperties: true }) fixtures?: Record<
    string,
    unknown
  >;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) areaM2!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) perimeterM!: string;
  @ApiProperty({ required: true }) cornerCount!: number;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) shrinkagePercent!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) cuttingAreaM2!: string;
}
