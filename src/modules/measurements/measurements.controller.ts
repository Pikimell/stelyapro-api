import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ApiListResponse } from '../../common/decorators/api-list-response.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ListRoomMeasurementQueryDto } from './dto/measurements-query.dto';
import { RoomMeasurementResponseDto } from './dto/measurements-response.dto';
import { CreateRoomMeasurementDto } from './dto/measurements.dto';
import { RoomMeasurementService } from './measurements.service';
@ApiTags('measurements')
@ApiBearerAuth()
@Roles('admin', 'manager', 'measurer')
@Controller('api/v1')
export class RoomMeasurementController {
  constructor(private readonly service: RoomMeasurementService) {}
  @Get('measurements') list(@Query() query: ListRoomMeasurementQueryDto) {
    return this.service.list(query);
  }
  @Get('measurements/:id') get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @ApiListResponse(RoomMeasurementResponseDto)
  @Get('rooms/:roomId/measurements')
  listForRoom(@Param('roomId') roomId: string, @Query() query: ResourceQueryDto) {
    return this.service.listForRoom(roomId, query);
  }
  @Post('rooms/:roomId/measurements') create(
    @Param('roomId') roomId: string,
    @Body() data: CreateRoomMeasurementDto,
  ) {
    return this.service.createForRoom(roomId, data);
  }
}
