import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/roles.decorator';
import { CalculationsService } from './calculations.service';
import { CalculateDto } from './dto/calculations.dto';
@Public()
@ApiTags('public')
@Controller('api/v1/public/calculations')
export class CalculationsPublicController {
  constructor(private readonly service: CalculationsService) {}
  @Post() @HttpCode(200) calculate(@Body() data: CalculateDto) {
    return this.service.calculate(data);
  }
}
