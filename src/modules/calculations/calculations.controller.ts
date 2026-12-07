import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { CalculationsService } from './calculations.service';
import { CalculateDto } from './dto/calculations.dto';
@ApiTags('calculations')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/calculations')
export class CalculationsController {
  constructor(private readonly service: CalculationsService) {}
  @Post() @HttpCode(200) calculate(@Body() data: CalculateDto) {
    return this.service.calculate(data);
  }
}
