import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReportQueryDto } from './dto/reporting.dto';
import { ReportingService } from './reporting.service';
@ApiTags('reporting')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/reports')
export class ReportingController {
  constructor(private readonly service: ReportingService) {}
  @Get('dashboard') dashboard() {
    return this.service.dashboard();
  }
  @Get('order-financials')
  @ApiOperation({
    description:
      'sortBy: createdAt, updatedAt, number, acceptedTotal, paidAmount, debtAmount, plannedMarginAmount. Margin is planned, based on the accepted estimate.',
  })
  financials(@Query() query: ReportQueryDto) {
    return this.service.financials(query);
  }
  @Get('debts')
  @ApiOperation({
    description: 'Same sorting as order-financials; only orders with positive debt.',
  })
  debts(@Query() query: ReportQueryDto) {
    return this.service.financials(query, true);
  }
  @Get('low-stock')
  @Roles('admin', 'manager', 'warehouse')
  @ApiOperation({
    description:
      'sortBy: createdAt, updatedAt, quantity, minimumQuantity, materialName. Includes configured materials with zero stock.',
  })
  lowStock(@Query() query: ReportQueryDto) {
    return this.service.lowStock(query);
  }
}
