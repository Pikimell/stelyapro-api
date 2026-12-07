import { ApiProperty } from '@nestjs/swagger';

export class MediaFileResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) storageKey!: string;
  @ApiProperty({ required: true }) mimeType!: string;
  @ApiProperty({ required: true }) sizeBytes!: number;
  @ApiProperty({ required: true }) originalName!: string;
  @ApiProperty({ required: true }) uploadedBy!: string;
  @ApiProperty({ required: true, enum: ['pending', 'ready'] }) status!: string;
}
