import { ApiProperty } from '@nestjs/swagger';

export class AppointmentResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) orderId!: string;
  @ApiProperty({ required: true, enum: ['measurement', 'installation', 'service'] }) type!: string;
  @ApiProperty({ required: true, format: 'date-time' }) startsAt!: string;
  @ApiProperty({ required: true, format: 'date-time' }) endsAt!: string;
  @ApiProperty({
    required: true,
    enum: ['planned', 'en_route', 'in_progress', 'completed', 'cancelled'],
  })
  status!: string;
  @ApiProperty({ required: false }) teamId?: string;
  @ApiProperty({ required: false }) employeeId?: string;
  @ApiProperty({ required: false }) notes?: string;
}
