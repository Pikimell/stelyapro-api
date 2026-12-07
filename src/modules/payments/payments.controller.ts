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
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ListPaymentQueryDto } from './dto/payments-query.dto';
import { PaymentResponseDto } from './dto/payments-response.dto';
import { CreatePaymentDto, PaymentStatusDto } from './dto/payments.dto';
import { PaymentService } from './payments.service';

@ApiTags('payments')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/payments')
export class PaymentController {
  constructor(private readonly service: PaymentService) {}
  @Post(':id/status') status(@Param('id') id: string, @Body() data: PaymentStatusDto) {
    return this.service.changeStatus(id, data.status);
  }
  @Get()
  @ApiOperation({
    summary: 'List payments',
    description:
      'sortBy: createdAt, updatedAt, amount, paidAt, status. Filters: orderId, status, type. Stable id tie-breaker.',
  })
  @ApiListResponse(PaymentResponseDto)
  list(@Query() query: ListPaymentQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: PaymentResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: PaymentResponseDto })
  create(@Body() data: CreatePaymentDto) {
    return this.service.create(data);
  }
}

@ApiTags('payments')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/orders/:orderId')
export class OrderPaymentsController {
  constructor(private readonly service: PaymentService) {}
  @ApiListResponse(PaymentResponseDto)
  @Get('payments')
  list(@Param('orderId') orderId: string, @Query() query: ResourceQueryDto) {
    return this.service.listForOrder(orderId, query);
  }
  @Get('payment-balance') balance(@Param('orderId') orderId: string) {
    return this.service.balance(orderId);
  }
}
