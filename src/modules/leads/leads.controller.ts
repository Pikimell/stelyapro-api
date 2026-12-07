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
import { ListLeadQueryDto } from './dto/leads-query.dto';
import { LeadResponseDto } from './dto/leads-response.dto';
import { ChangeLeadStatusDto, ConvertLeadDto, CreateLeadDto, UpdateLeadDto } from './dto/leads.dto';
import { LeadService } from './leads.service';
import { ConvertLeadWorkflow } from './workflows/convert-lead.workflow';

@ApiTags('leads')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/leads')
export class LeadController {
  constructor(
    private readonly service: LeadService,
    private readonly convert: ConvertLeadWorkflow,
  ) {}
  @Post(':id/convert') convertLead(@Param('id') id: string, @Body() data: ConvertLeadDto) {
    return this.convert.execute(id, data);
  }
  @Post(':id/status') status(@Param('id') id: string, @Body() data: ChangeLeadStatusDto) {
    return this.service.changeStatus(id, data);
  }
  @Get()
  @ApiOperation({
    summary: 'List leads',
    description:
      'sortBy: createdAt, updatedAt, contactName, status. Filters: status, customerId. Stable id tie-breaker.',
  })
  @ApiListResponse(LeadResponseDto)
  list(@Query() query: ListLeadQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: LeadResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: LeadResponseDto })
  create(@Body() data: CreateLeadDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: LeadResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateLeadDto) {
    return this.service.update(id, data);
  }
}
