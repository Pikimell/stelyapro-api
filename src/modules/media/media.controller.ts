import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiListResponse } from '../../common/decorators/api-list-response.decorator';
import { CurrentUser, CurrentUserData } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ListMediaFileQueryDto } from './dto/media-query.dto';
import { MediaFileResponseDto } from './dto/media-response.dto';
import { CreateMediaFileDto } from './dto/media.dto';
import { MediaFileService } from './media.service';

@ApiTags('media')
@ApiBearerAuth()
@Roles('admin', 'manager', 'warehouse', 'measurer', 'installer')
@Controller('api/v1/media')
export class MediaFileController {
  constructor(private readonly service: MediaFileService) {}
  @Post(':id/confirm') confirm(@Param('id') id: string) {
    return this.service.confirm(id);
  }
  @Get(':id/download') download(@Param('id') id: string) {
    return this.service.download(id);
  }
  @Get()
  @ApiOperation({
    summary: 'List media',
    description:
      'sortBy: createdAt, updatedAt, originalName, sizeBytes. Filters: status. Stable id tie-breaker.',
  })
  @ApiListResponse(MediaFileResponseDto)
  list(@Query() query: ListMediaFileQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: MediaFileResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  create(@Body() data: CreateMediaFileDto, @CurrentUser() user: CurrentUserData) {
    return this.service.create(data, user.id);
  }
}
