import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDefined,
  IsInt,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Field } from '../../../common/validation/fields';
export class PointDto {
  @ApiProperty({ type: 'integer', minimum: -1000000, maximum: 1000000, description: 'Millimetres' })
  @IsInt()
  @Min(-1000000)
  @Max(1000000)
  x!: number;
  @ApiProperty({ type: 'integer', minimum: -1000000, maximum: 1000000, description: 'Millimetres' })
  @IsInt()
  @Min(-1000000)
  @Max(1000000)
  y!: number;
}
export class GeometryDto {
  @ApiProperty({ type: [PointDto], minItems: 3, maxItems: 100 })
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => PointDto)
  vertices!: PointDto[];
}
export class CreateRoomMeasurementDto {
  @Field('id', { optional: true }) measuredBy?: string;
  @Field('date') measuredAt!: string;
  @Field('enum', { values: ['rectangle', 'l_shape', 'polygon'] }) shapeType!: string;
  @ApiProperty({ type: GeometryDto })
  @IsDefined()
  @ValidateNested()
  @Type(() => GeometryDto)
  geometry!: GeometryDto;
  @Field('object', { optional: true }) fixtures?: Record<string, unknown>;
  @Field('decimal', { optional: true }) shrinkagePercent?: string;
}
