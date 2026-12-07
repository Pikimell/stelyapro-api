import { ApiProperty } from '@nestjs/swagger';

export class PaymentResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) orderId!: string;
  @ApiProperty({ required: true, enum: ['payment', 'refund'] }) type!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) amount!: string;
  @ApiProperty({ required: true, enum: ['UAH'] }) currency!: string;
  @ApiProperty({ required: true, enum: ['cash', 'bank_transfer', 'card', 'other'] })
  method!: string;
  @ApiProperty({ required: true, enum: ['pending', 'completed', 'failed', 'cancelled'] })
  status!: string;
  @ApiProperty({ required: false, format: 'date-time' }) paidAt?: string;
  @ApiProperty({ required: false }) externalReference?: string;
  @ApiProperty({ required: false }) notes?: string;
}
