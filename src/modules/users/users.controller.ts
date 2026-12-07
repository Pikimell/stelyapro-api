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
import { ListUserQueryDto } from './dto/users-query.dto';
import { UserResponseDto } from './dto/users-response.dto';
import { CreateUserDto, UpdateUserDto } from './dto/users.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@Roles('admin')
@Controller('api/v1/users')
export class UserController {
  constructor(private readonly service: UsersService) {}
  @Get()
  @ApiOperation({
    summary: 'List users',
    description:
      'sortBy: createdAt, updatedAt, displayName, email, role. Filters: isActive. Stable id tie-breaker.',
  })
  @ApiListResponse(UserResponseDto)
  list(@Query() query: ListUserQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: UserResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: UserResponseDto })
  create(@Body() data: CreateUserDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: UserResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateUserDto) {
    return this.service.update(id, data);
  }
}
