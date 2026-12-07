import { ApiProperty } from '@nestjs/swagger';

export class PortfolioMediaResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty() mediaFileId!: string;
  @ApiProperty() sortOrder!: number;
  @ApiProperty() isCover!: boolean;
}

export class CeilingSolutionResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) slug!: string;
  @ApiProperty({ required: true }) title!: string;
  @ApiProperty({ required: true }) description!: string;
  @ApiProperty({ required: true }) category!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) startingPrice!: string;
  @ApiProperty({ required: true, enum: ['m2', 'm', 'pcs'] }) priceUnit!: string;
  @ApiProperty({ required: false, type: 'array', items: { type: 'string' } }) features?: string[];
  @ApiProperty({ required: true }) isPublished!: boolean;
  @ApiProperty({ required: true }) sortOrder!: number;
}

export class PortfolioProjectResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) title!: string;
  @ApiProperty({
    required: true,
    enum: ['living_room', 'kitchen', 'bedroom', 'bathroom', 'office', 'other'],
  })
  roomType!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) areaM2!: string;
  @ApiProperty({ required: true, description: 'Exact decimal string' }) totalPrice!: string;
  @ApiProperty({ required: true }) installationDuration!: string;
  @ApiProperty({ required: true }) description!: string;
  @ApiProperty({ required: true }) isPublished!: boolean;
  @ApiProperty({ type: [PortfolioMediaResponseDto] }) media!: PortfolioMediaResponseDto[];
}

export class TestimonialResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) authorName!: string;
  @ApiProperty({ required: true }) rating!: number;
  @ApiProperty({ required: true }) text!: string;
  @ApiProperty({ required: false }) projectDescription?: string;
  @ApiProperty({ required: true, format: 'date-time' }) reviewedAt!: string;
  @ApiProperty({ required: true }) isPublished!: boolean;
}

export class FaqItemResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
  @ApiProperty({ format: 'date-time' }) updatedAt!: string;
  @ApiProperty({ required: true }) question!: string;
  @ApiProperty({ required: true }) answer!: string;
  @ApiProperty({ required: true }) sortOrder!: number;
  @ApiProperty({ required: true }) isPublished!: boolean;
}
