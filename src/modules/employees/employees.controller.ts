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
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { objectId } from '../../common/persistence/resource.repository';
import {
  ListEmployeeQueryDto,
  ListTeamMemberQueryDto,
  ListTeamQueryDto,
} from './dto/employees-query.dto';
import {
  EmployeeResponseDto,
  TeamMemberResponseDto,
  TeamResponseDto,
} from './dto/employees-response.dto';
import {
  CreateEmployeeDto,
  CreateTeamDto,
  CreateTeamMemberDto,
  LeaveTeamDto,
  UpdateEmployeeDto,
  UpdateTeamDto,
} from './dto/employees.dto';
import { EmployeeService, TeamMemberService, TeamService } from './employees.service';

@ApiTags('employees')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/employees')
export class EmployeeController {
  constructor(private readonly service: EmployeeService) {}
  @Get()
  @ApiOperation({
    summary: 'List employees',
    description:
      'sortBy: createdAt, updatedAt, name, position. Filters: isActive. Stable id tie-breaker.',
  })
  @ApiListResponse(EmployeeResponseDto)
  list(@Query() query: ListEmployeeQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: EmployeeResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: EmployeeResponseDto })
  create(@Body() data: CreateEmployeeDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: EmployeeResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateEmployeeDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('employees')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/teams')
export class TeamController {
  constructor(private readonly service: TeamService) {}
  @Get()
  @ApiOperation({
    summary: 'List teams',
    description: 'sortBy: createdAt, updatedAt, name. Filters: isActive. Stable id tie-breaker.',
  })
  @ApiListResponse(TeamResponseDto)
  list(@Query() query: ListTeamQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: TeamResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post()
  @ApiCreatedResponse({ type: TeamResponseDto })
  create(@Body() data: CreateTeamDto) {
    return this.service.create(data);
  }
  @Patch(':id')
  @ApiOkResponse({ type: TeamResponseDto })
  update(@Param('id') id: string, @Body() data: UpdateTeamDto) {
    return this.service.update(id, data);
  }
}

@ApiTags('employees')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/team-members')
export class TeamMemberController {
  constructor(private readonly service: TeamMemberService) {}
  @Get()
  @ApiOperation({
    summary: 'List team-members',
    description:
      'sortBy: createdAt, updatedAt, joinedAt. Filters: teamId, employeeId. Stable id tie-breaker.',
  })
  @ApiListResponse(TeamMemberResponseDto)
  list(@Query() query: ListTeamMemberQueryDto) {
    return this.service.list(query);
  }
  @Get(':id')
  @ApiOkResponse({ type: TeamMemberResponseDto })
  get(@Param('id') id: string) {
    return this.service.get(id);
  }
  @Post(':id/leave') leave(@Param('id') id: string, @Body() data: LeaveTeamDto) {
    return this.service.leave(id, data.leftAt);
  }
}

@ApiTags('employees')
@ApiBearerAuth()
@Roles('admin', 'manager')
@Controller('api/v1/teams/:teamId/members')
export class NestedTeamMembersController {
  constructor(private readonly service: TeamMemberService) {}
  @ApiListResponse(TeamMemberResponseDto)
  @Get()
  list(@Param('teamId') teamId: string, @Query() query: ResourceQueryDto) {
    return this.service.repository.list(query, { teamId: objectId(teamId) });
  }
  @Post() create(@Param('teamId') teamId: string, @Body() data: CreateTeamMemberDto) {
    return this.service.createForTeam(teamId, data);
  }
}
