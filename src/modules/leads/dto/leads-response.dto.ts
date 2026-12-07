import { ApiProperty } from '@nestjs/swagger';

export class LeadResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: false }) customerId?: string;
  @ApiProperty({ required: true }) contactName!: string;
  @ApiProperty({ required: true }) contactPhone!: string;
  @ApiProperty({ required: false }) roomDescription?: string;
  @ApiProperty({ required: true, enum: ['website', 'phone', 'referral', 'manual', 'other'] })
  source!: string;
  @ApiProperty({ required: true, enum: ['new', 'contacted', 'qualified', 'converted', 'lost'] })
  status!: string;
  @ApiProperty({ required: false }) assignedTo?: string;
  @ApiProperty({ required: false, type: Object, additionalProperties: true })
  calculatorSnapshot?: Record<string, unknown>;
  @ApiProperty({ required: false }) lostReason?: string;
}
