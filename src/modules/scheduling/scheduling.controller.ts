import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiListResponse } from '../../common/decorators/api-list-response.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ListAppointmentQueryDto } from './dto/scheduling-query.dto';
import { AppointmentResponseDto } from './dto/scheduling-response.dto';
import { CreateAppointmentDto, UpdateAppointmentDto } from './dto/scheduling.dto';
import { AppointmentService } from './scheduling.service';

@ApiTags('scheduling')
@ApiBearerAuth()
@Roles('admin', 'manager', 'measurer', 'installer')
@Controller('api/v1/appointments')
export class AppointmentController {
  constructor(private readonly service: AppointmentService) {}
  @Get()
  @ApiOperation({
    summary: 'List appointments',
    description:
      'sortBy: createdAt, updatedAt, startsAt, endsAt, status. Filters: orderId, employeeId, teamId, status, type. Stable id tie-breaker.',
  })
  @ApiListResponse(AppointmentResponseDto)
  list(@Query() query: ListAppointmentQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: AppointmentResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: AppointmentResponseDto })
  create(@Body() data: CreateAppointmentDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: AppointmentResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateAppointmentDto) {
    return this.service.update(id, data);
  }
}
