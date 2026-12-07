import { ApiProperty } from '@nestjs/swagger';

export class OrderResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) number!: string;
  @ApiProperty({ required: true }) customerId!: string;
  @ApiProperty({ required: false }) leadId?: string;
  @ApiProperty({ required: false }) managerId?: string;
  @ApiProperty({
    required: true,
    enum: ['new', 'measured', 'approved', 'production', 'installation', 'completed', 'cancelled'],
  })
  stage!: string;
  @ApiProperty({ required: true }) city!: string;
  @ApiProperty({ required: true }) streetAddress!: string;
  @ApiProperty({ required: false }) apartment?: string;
  @ApiProperty({ required: false }) accessNotes?: string;
  @ApiProperty({ required: true, enum: ['website', 'phone', 'referral', 'manual', 'other'] })
  source!: string;
  @ApiProperty({ required: false }) notes?: string;
  @ApiProperty({ required: false, format: 'date-time' }) completedAt?: string;
  @ApiProperty({ required: false, format: 'date-time' }) cancelledAt?: string;
}

export class RoomResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) orderId!: string;
  @ApiProperty({ required: true }) name!: string;
  @ApiProperty({
    required: true,
    enum: ['living_room', 'kitchen', 'bedroom', 'bathroom', 'office', 'other'],
  })
  roomType!: string;
  @ApiProperty({ required: false }) notes?: string;
  @ApiProperty({ required: true }) sortOrder!: number;
}

export class OrderStageHistoryResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) orderId!: string;
  @ApiProperty({ required: true }) fromStage!: string;
  @ApiProperty({ required: true }) toStage!: string;
  @ApiProperty({ required: true }) changedBy!: string;
  @ApiProperty({ required: false }) reason?: string;
}

export class OrderAttachmentResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) orderId!: string;
  @ApiProperty({ required: true }) mediaFileId!: string;
  @ApiProperty({ required: true, enum: ['photo', 'drawing', 'document', 'other'] }) type!: string;
  @ApiProperty({ required: true }) uploadedBy!: string;
}
