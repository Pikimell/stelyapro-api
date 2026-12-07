import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiListResponse } from '../../common/decorators/api-list-response.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ListWorkLogQueryDto, ListWorkShiftQueryDto } from './dto/workforce-query.dto';
import { WorkLogResponseDto, WorkShiftResponseDto } from './dto/workforce-response.dto';
import { CloseWorkShiftDto, CreateWorkLogDto, CreateWorkShiftDto } from './dto/workforce.dto';
import { CloseWorkShiftWorkflow } from './workflows/close-work-shift.workflow';
import { WorkLogService, WorkShiftService } from './workforce.service';

@ApiTags('workforce')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/work-shifts')
export class WorkShiftController {
  constructor(
    private readonly service: WorkShiftService,
    private readonly close: CloseWorkShiftWorkflow,
  ) {}
  @Post(':id/close') closeShift(@Param('id') id: string, @Body() data: CloseWorkShiftDto) {
    return this.close.execute(id, data.endedAt);
  }
  @Get()
  @ApiOperation({
    summary: 'List work-shifts',
    description:
      'sortBy: createdAt, updatedAt, startedAt, endedAt. Filters: employeeId. Stable id tie-breaker.',
  })
  @ApiListResponse(WorkShiftResponseDto)
  list(@Query() query: ListWorkShiftQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: WorkShiftResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: WorkShiftResponseDto })
  create(@Body() data: CreateWorkShiftDto) {
    return this.service.create(data);
  }
}

@ApiTags('workforce')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/work-logs')
export class WorkLogController {
  constructor(private readonly service: WorkLogService) {}
  @Get()
  @ApiOperation({
    summary: 'List work-logs',
    description:
      'sortBy: createdAt, updatedAt, performedAt, amount. Filters: orderId, employeeId. Stable id tie-breaker.',
  })
  @ApiListResponse(WorkLogResponseDto)
  list(@Query() query: ListWorkLogQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: WorkLogResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: WorkLogResponseDto })
  create(@Body() data: CreateWorkLogDto) {
    return this.service.create(data);
  }
}
