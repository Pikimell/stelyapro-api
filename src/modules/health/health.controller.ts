import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiProperty, ApiTags } from '@nestjs/swagger';

class StatusResponse {
  @ApiProperty({ example: 'ok' })
  status!: string;
}

@ApiTags('Status')
@Controller()
export class HealthController {
  @Get()
  @ApiOkResponse({ type: StatusResponse, description: 'API is running (not a database readiness check).' })
  getStatus(): StatusResponse {
    return { status: 'ok' };
  }
}
