import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { Employee } from './schemas/employee.schema';
import { TeamMember } from './schemas/team-member.schema';
import { Team } from './schemas/team.schema';

@Injectable()
export class EmployeeRepository extends ResourceRepository<Employee> {
  constructor(@InjectModel(Employee.name) model: Model<Employee>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'name', 'position'],
      search: ['name', 'phone'],
      filters: ['isActive'],
    });
  }
}

@Injectable()
export class TeamRepository extends ResourceRepository<Team> {
  constructor(@InjectModel(Team.name) model: Model<Team>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'name'],
      search: ['name'],
      filters: ['isActive'],
    });
  }
}

@Injectable()
export class TeamMemberRepository extends ResourceRepository<TeamMember> {
  constructor(@InjectModel(TeamMember.name) model: Model<TeamMember>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'joinedAt'],
      search: [],
      filters: ['teamId', 'employeeId'],
    });
  }
}
