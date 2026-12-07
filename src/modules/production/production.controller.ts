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
import { ListProductionJobQueryDto } from './dto/production-query.dto';
import { ProductionJobResponseDto } from './dto/production-response.dto';
import {
  CompleteProductionJobDto,
  CreateProductionJobDto,
  ProductionStatusDto,
  UpdateProductionJobDto,
} from './dto/production.dto';
import { ProductionJobService } from './production.service';
import { CompleteProductionJobWorkflow } from './workflows/complete-production-job.workflow';

@ApiTags('production')
@ApiBearerAuth()
@Roles('admin', 'manager', 'warehouse')
@Controller('api/v1/production-jobs')
export class ProductionJobController {
  constructor(
    private readonly service: ProductionJobService,
    private readonly complete: CompleteProductionJobWorkflow,
  ) {}
  @Post(':id/complete') completeJob(
    @Param('id') id: string,
    @Body() data: CompleteProductionJobDto,
  ) {
    return this.complete.execute(id, data.actualAreaM2);
  }
  @Post(':id/status') status(@Param('id') id: string, @Body() data: ProductionStatusDto) {
    return this.service.changeStatus(id, data.status);
  }
  @Get()
  @ApiOperation({
    summary: 'List production-jobs',
    description:
      'sortBy: createdAt, updatedAt, status, plannedAreaM2, startedAt. Filters: orderId, status, materialId. Stable id tie-breaker.',
  })
  @ApiListResponse(ProductionJobResponseDto)
  list(@Query() query: ListProductionJobQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: ProductionJobResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: ProductionJobResponseDto })
  create(@Body() data: CreateProductionJobDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: ProductionJobResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateProductionJobDto) {
    return this.service.update(id, data);
  }
}
