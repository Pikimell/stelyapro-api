import { BadRequestException, Injectable } from '@nestjs/common';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import {
  CreateEmployeeDto,
  CreateTeamDto,
  CreateTeamMemberDto,
  UpdateEmployeeDto,
  UpdateTeamDto,
} from './dto/employees.dto';
import { EmployeeRepository, TeamMemberRepository, TeamRepository } from './employees.repository';

@Injectable()
export class EmployeeService {
  constructor(
    readonly repository: EmployeeRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateEmployeeDto) {
    await this.references.check(data, { userId: 'User' });
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateEmployeeDto) {
    await this.references.check(data, { userId: 'User' });
    return this.repository.update(id, data);
  }
}

@Injectable()
export class TeamService {
  constructor(
    readonly repository: TeamRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateTeamDto) {
    await this.references.check(data, { leaderId: 'Employee' });
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateTeamDto) {
    await this.references.check(data, { leaderId: 'Employee' });
    return this.repository.update(id, data);
  }
}

@Injectable()
export class TeamMemberService {
  constructor(
    readonly repository: TeamMemberRepository,
    protected readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async createForTeam(teamId: string, data: CreateTeamMemberDto) {
    await this.references.check({ ...data, teamId }, { employeeId: 'Employee', teamId: 'Team' });
    return this.repository.create({ ...data, teamId });
  }
  async leave(id: string, leftAt: string) {
    const membership = await this.get(id);
    if (new Date(leftAt) < membership.joinedAt)
      throw new BadRequestException('leftAt must be on or after joinedAt');
    return this.repository.update(id, { leftAt: new Date(leftAt) }, undefined, { leftAt: null });
  }
}
