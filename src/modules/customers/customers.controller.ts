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
import { CustomerService } from './customers.service';
import { ListCustomerQueryDto } from './dto/customers-query.dto';
import { CustomerResponseDto } from './dto/customers-response.dto';
import { CreateCustomerDto, UpdateCustomerDto } from './dto/customers.dto';

@ApiTags('customers')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/customers')
export class CustomerController {
  constructor(private readonly service: CustomerService) {}
  @Get()
  @ApiOperation({
    summary: 'List customers',
    description: 'sortBy: createdAt, updatedAt, name, phone. Filters: none. Stable id tie-breaker.',
  })
  @ApiListResponse(CustomerResponseDto)
  list(@Query() query: ListCustomerQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: CustomerResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: CustomerResponseDto })
  create(@Body() data: CreateCustomerDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: CustomerResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateCustomerDto) {
    return this.service.update(id, data);
  }
}
