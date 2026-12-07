import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiListResponse } from '../../common/decorators/api-list-response.decorator';
import { CurrentUser, CurrentUserData } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import {
  ListStockBalanceQueryDto,
  ListStockMovementQueryDto,
  ListWarehouseMaterialSettingQueryDto,
  ListWarehouseQueryDto,
} from './dto/inventory-query.dto';
import {
  StockBalanceResponseDto,
  StockMovementResponseDto,
  WarehouseMaterialSettingResponseDto,
  WarehouseResponseDto,
} from './dto/inventory-response.dto';
import {
  CreateStockMovementDto,
  CreateWarehouseDto,
  CreateWarehouseMaterialSettingDto,
  UpdateStockMovementDto,
  UpdateWarehouseDto,
  UpdateWarehouseMaterialSettingDto,
} from './dto/inventory.dto';
import {
  StockBalanceService,
  StockMovementService,
  WarehouseMaterialSettingService,
  WarehouseService,
} from './inventory.service';
import { PostStockMovementWorkflow } from './workflows/post-stock-movement.workflow';
import { ReverseStockMovementWorkflow } from './workflows/reverse-stock-movement.workflow';

@ApiTags('inventory')
@ApiBearerAuth()
@Roles('admin', 'manager', 'warehouse')
@Controller('api/v1/warehouses')
export class WarehouseController {
  constructor(private readonly service: WarehouseService) {}
  @Get()
  @ApiOperation({
    summary: 'List warehouses',
    description: 'sortBy: createdAt, updatedAt, name. Filters: isActive. Stable id tie-breaker.',
  })
  @ApiListResponse(WarehouseResponseDto)
  list(@Query() query: ListWarehouseQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: WarehouseResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: WarehouseResponseDto })
  create(@Body() data: CreateWarehouseDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: WarehouseResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateWarehouseDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('inventory')
@ApiBearerAuth()
@Roles('admin', 'manager', 'warehouse')
@Controller('api/v1/stock-movements')
export class StockMovementController {
  constructor(
    private readonly service: StockMovementService,
    private readonly post: PostStockMovementWorkflow,
    private readonly reverse: ReverseStockMovementWorkflow,
  ) {}
  @Post(':id/post') postMovement(@Param('id') id: string) {
    return this.post.execute(id);
  }
  @Post(':id/reverse') reverseMovement(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.reverse.execute(id, user.id);
  }
  @Get()
  @ApiOperation({
    summary: 'List stock-movements',
    description:
      'sortBy: createdAt, updatedAt, postedAt, status. Filters: warehouseId, orderId, teamId, status, type. Stable id tie-breaker.',
  })
  @ApiListResponse(StockMovementResponseDto)
  list(@Query() query: ListStockMovementQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: StockMovementResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: StockMovementResponseDto })
  create(@Body() data: CreateStockMovementDto, @CurrentUser() user: CurrentUserData) {
    return this.service.create(data, user.id);
  }
  @Patch(':id')
  @ApiOkResponse({ type: StockMovementResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateStockMovementDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('inventory')
@ApiBearerAuth()
@Roles('admin', 'manager', 'warehouse')
@Controller('api/v1/stock-balances')
export class StockBalanceController {
  constructor(private readonly service: StockBalanceService) {}
  @Get()
  @ApiOperation({
    summary: 'List stock-balances',
    description:
      'sortBy: createdAt, updatedAt, quantity. Filters: warehouseId, materialId. Stable id tie-breaker.',
  })
  @ApiListResponse(StockBalanceResponseDto)
  list(@Query() query: ListStockBalanceQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: StockBalanceResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
}

@ApiTags('inventory')
@ApiBearerAuth()
@Roles('admin', 'manager', 'warehouse')
@Controller('api/v1/warehouse-material-settings')
export class WarehouseMaterialSettingController {
  constructor(private readonly service: WarehouseMaterialSettingService) {}
  @Get()
  @ApiOperation({
    summary: 'List warehouse-material-settings',
    description:
      'sortBy: createdAt, updatedAt, minimumQuantity. Filters: warehouseId, materialId. Stable id tie-breaker.',
  })
  @ApiListResponse(WarehouseMaterialSettingResponseDto)
  list(@Query() query: ListWarehouseMaterialSettingQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: WarehouseMaterialSettingResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: WarehouseMaterialSettingResponseDto })
  create(@Body() data: CreateWarehouseMaterialSettingDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: WarehouseMaterialSettingResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateWarehouseMaterialSettingDto) {
    return this.service.update(id, data);
  }
}
