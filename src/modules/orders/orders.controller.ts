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
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { objectId } from '../../common/persistence/resource.repository';
import {
  ListOrderAttachmentQueryDto,
  ListOrderQueryDto,
  ListOrderStageHistoryQueryDto,
  ListRoomQueryDto,
} from './dto/orders-query.dto';
import {
  OrderAttachmentResponseDto,
  OrderResponseDto,
  OrderStageHistoryResponseDto,
  RoomResponseDto,
} from './dto/orders-response.dto';
import {
  CreateOrderAttachmentDto,
  CreateOrderDto,
  CreateRoomDto,
  TransitionOrderDto,
  UpdateOrderAttachmentDto,
  UpdateOrderDto,
  UpdateRoomDto,
} from './dto/orders.dto';
import {
  OrderAttachmentService,
  OrderService,
  OrderStageHistoryService,
  RoomService,
} from './orders.service';
import { TransitionOrderWorkflow } from './workflows/transition-order.workflow';

@ApiTags('orders')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/orders')
export class OrderController {
  constructor(
    private readonly service: OrderService,
    private readonly transition: TransitionOrderWorkflow,
  ) {}
  @Post(':id/transitions')
  transitionStage(
    @Param('id') id: string,
    @Body() data: TransitionOrderDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.transition.execute(id, data, user.id);
  }
  @Get()
  @ApiOperation({
    summary: 'List orders',
    description:
      'sortBy: createdAt, updatedAt, number, stage, city. Filters: stage, customerId. Stable id tie-breaker.',
  })
  @ApiListResponse(OrderResponseDto)
  list(@Query() query: ListOrderQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: OrderResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: OrderResponseDto })
  create(@Body() data: CreateOrderDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: OrderResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateOrderDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('orders')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/rooms')
export class RoomController {
  constructor(private readonly service: RoomService) {}
  @Get()
  @ApiOperation({
    summary: 'List rooms',
    description:
      'sortBy: createdAt, updatedAt, name, sortOrder. Filters: orderId. Stable id tie-breaker.',
  })
  @ApiListResponse(RoomResponseDto)
  list(@Query() query: ListRoomQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: RoomResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Patch(':id')
  @ApiOkResponse({ type: RoomResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateRoomDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('orders')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/order-stage-history')
export class OrderStageHistoryController {
  constructor(private readonly service: OrderStageHistoryService) {}
  @Get()
  @ApiOperation({
    summary: 'List order-stage-history',
    description: 'sortBy: createdAt, updatedAt, orderId. Filters: orderId. Stable id tie-breaker.',
  })
  @ApiListResponse(OrderStageHistoryResponseDto)
  list(@Query() query: ListOrderStageHistoryQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: OrderStageHistoryResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
}

@ApiTags('orders')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/order-attachments')
export class OrderAttachmentController {
  constructor(private readonly service: OrderAttachmentService) {}
  @Get()
  @ApiOperation({
    summary: 'List order-attachments',
    description: 'sortBy: createdAt, updatedAt. Filters: orderId. Stable id tie-breaker.',
  })
  @ApiListResponse(OrderAttachmentResponseDto)
  list(@Query() query: ListOrderAttachmentQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: OrderAttachmentResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Patch(':id')
  @ApiOkResponse({ type: OrderAttachmentResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateOrderAttachmentDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('orders')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/orders/:orderId')
export class NestedOrdersController {
  constructor(
    private readonly rooms: RoomService,
    private readonly attachments: OrderAttachmentService,
    private readonly history: OrderStageHistoryService,
  ) {}
  @ApiListResponse(RoomResponseDto)
  @Get('rooms')
  listRooms(@Param('orderId') orderId: string, @Query() query: ResourceQueryDto) {
    return this.rooms.listForOrder(orderId, query);
  }
  @Post('rooms') createRoom(@Param('orderId') orderId: string, @Body() data: CreateRoomDto) {
    return this.rooms.createForOrder(orderId, data);
  }
  @ApiListResponse(OrderAttachmentResponseDto)
  @Get('attachments')
  listAttachments(@Param('orderId') orderId: string, @Query() query: ResourceQueryDto) {
    return this.attachments.repository.list(query, { orderId: objectId(orderId) });
  }
  @Post('attachments') createAttachment(
    @Param('orderId') orderId: string,
    @Body() data: CreateOrderAttachmentDto,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.attachments.createForOrder(orderId, data, user.id);
  }
  @ApiListResponse(OrderStageHistoryResponseDto)
  @Get('stage-history')
  listHistory(@Param('orderId') orderId: string, @Query() query: ResourceQueryDto) {
    return this.history.repository.list(query, { orderId: objectId(orderId) });
  }
}
