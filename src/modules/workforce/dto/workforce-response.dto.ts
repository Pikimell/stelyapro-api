import { ApiProperty } from '@nestjs/swagger';

export class WorkShiftResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) employeeId!: string;
  @ApiProperty({ required: true, format: 'date-time' }) startedAt!: string;
  @ApiProperty({ required: false, format: 'date-time' }) endedAt?: string;
  @ApiProperty({ required: false }) notes?: string;
}

export class WorkLogResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) employeeId!: string;
  @ApiProperty({ required: true }) orderId!: string;
  @ApiProperty({ required: false }) appointmentId?: string;
  @ApiProperty({ required: true }) serviceId!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) quantity!: string;
  @ApiProperty({ required: true, format: 'date-time' }) performedAt!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) rateSnapshot!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) amount!: string;
}
