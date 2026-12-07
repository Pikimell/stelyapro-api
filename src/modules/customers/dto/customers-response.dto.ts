import { ApiProperty } from '@nestjs/swagger';

export class CustomerResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true, enum: ['individual', 'company'] }) type!: string;
  @ApiProperty({ required: true }) name!: string;
  @ApiProperty({ required: true }) phone!: string;
  @ApiProperty({ required: false }) email?: string;
  @ApiProperty({ required: false }) notes?: string;
}
