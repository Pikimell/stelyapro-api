import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { Field } from '../../../common/validation/fields';
export class CalculationItemDto {
  @Field('id') catalogItemId!: string;
  @Field('decimal', { optional: true }) areaM2?: string;
  @Field('decimal', { optional: true }) perimeterM?: string;
  @Field('decimal', { optional: true }) quantity?: string;
}
export class CalculateDto {
  @ApiProperty({ type: [CalculationItemDto], minItems: 1, maxItems: 100 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CalculationItemDto)
  items!: CalculationItemDto[];
}
