import { ApiProperty } from '@nestjs/swagger';

export class EmployeeResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: false }) userId?: string;
  @ApiProperty({ required: true }) name!: string;
  @ApiProperty({ required: true }) phone!: string;
  @ApiProperty({ required: true }) position!: string;
  @ApiProperty({ required: true }) isActive!: boolean;
}

export class TeamResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) name!: string;
  @ApiProperty({ required: false }) leaderId?: string;
  @ApiProperty({ required: true }) isActive!: boolean;
}

export class TeamMemberResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) teamId!: string;
  @ApiProperty({ required: true }) employeeId!: string;
  @ApiProperty({ required: true, format: 'date-time' }) joinedAt!: string;
  @ApiProperty({ required: false, format: 'date-time' }) leftAt?: string;
}
