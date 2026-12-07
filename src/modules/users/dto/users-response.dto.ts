import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) email!: string;
  @ApiProperty({ required: true }) displayName!: string;
  @ApiProperty({ required: true, enum: ['admin', 'manager', 'warehouse', 'measurer', 'installer'] })
  role!: string;
  @ApiProperty({ required: true }) isActive!: boolean;
}
