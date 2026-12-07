import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ValidateIf, ValidateNested } from 'class-validator';
import { Field } from '../../../common/validation/fields';
import { CalculateDto } from '../../calculations/dto/calculations.dto';
export class PublicLeadDto {
  @Field('string', { max: 120 }) contactName!: string;
  @Field('string', { max: 40 }) contactPhone!: string;
  @Field('string', { optional: true }) roomDescription?: string;
  @ApiPropertyOptional({ type: CalculateDto })
  @ValidateIf((_object, value) => value !== undefined)
  @ValidateNested()
  @Type(() => CalculateDto)
  calculation?: CalculateDto;
}
