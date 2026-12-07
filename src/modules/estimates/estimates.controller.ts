import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ApiListResponse } from '../../common/decorators/api-list-response.decorator';
import { CurrentUser, CurrentUserData } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ListEstimateQueryDto } from './dto/estimates-query.dto';
import { EstimateItemResponseDto, EstimateResponseDto } from './dto/estimates-response.dto';
import {
  CreateEstimateDto,
  EstimateItemDto,
  EstimateStatusDto,
  UpdateEstimateDto,
} from './dto/estimates.dto';
import { EstimateService } from './estimates.service';
import { AcceptEstimateWorkflow } from './workflows/accept-estimate.workflow';
@ApiTags('estimates')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1')
export class EstimateController {
  constructor(
    private readonly service: EstimateService,
    private readonly accept: AcceptEstimateWorkflow,
  ) {}
  @Get('estimates') list(@Query() query: ListEstimateQueryDto) {
    return this.service.list(query);
  }
  @Get('estimates/:id') get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @ApiListResponse(EstimateResponseDto)
  @Get('orders/:orderId/estimates')
  listForOrder(@Param('orderId') orderId: string, @Query() query: ResourceQueryDto) {
    return this.service.listForOrder(orderId, query);
  }
  @Post('orders/:orderId/estimates') create(
    @Param('orderId') orderId: string,
    @Body() data: CreateEstimateDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.service.createForOrder(orderId, data, user.id);
  }
  @Patch('estimates/:id') update(@Param('id') id: string, @Body() data: UpdateEstimateDto) {
    return this.service.update(id, data);
  }
  @Post('estimates/:id/accept') acceptVersion(@Param('id') id: string) {
    return this.accept.execute(id);
  }
  @Post('estimates/:id/status') status(@Param('id') id: string, @Body() data: EstimateStatusDto) {
    return this.service.setStatus(id, data.status);
  }
  @ApiListResponse(EstimateItemResponseDto)
  @Get('estimates/:id/items')
  items(@Param('id') id: string, @Query() query: ResourceQueryDto) {
    return this.service.listItems(id, query);
  }
  @Post('estimates/:id/items') addItem(@Param('id') id: string, @Body() data: EstimateItemDto) {
    return this.service.setItem(id, data);
  }
  @Patch('estimates/:id/items/:itemId') replaceItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body() data: EstimateItemDto,
  ) {
    return this.service.setItem(id, data, itemId);
  }
  @Delete('estimates/:id/items/:itemId') removeItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
  ) {
    return this.service.removeItem(id, itemId);
  }
}
