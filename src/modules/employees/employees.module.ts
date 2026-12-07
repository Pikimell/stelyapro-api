import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  EmployeeController,
  NestedTeamMembersController,
  TeamController,
  TeamMemberController,
} from './employees.controller';
import { EmployeeRepository, TeamMemberRepository, TeamRepository } from './employees.repository';
import { EmployeeService, TeamMemberService, TeamService } from './employees.service';
import { Employee, EmployeeSchema } from './schemas/employee.schema';
import { TeamMember, TeamMemberSchema } from './schemas/team-member.schema';
import { Team, TeamSchema } from './schemas/team.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Employee.name, schema: EmployeeSchema },
      { name: Team.name, schema: TeamSchema },
      { name: TeamMember.name, schema: TeamMemberSchema },
    ]),
  ],
  controllers: [
    NestedTeamMembersController,
    EmployeeController,
    TeamController,
    TeamMemberController,
  ],
  providers: [
    EmployeeService,
    TeamService,
    TeamMemberService,
    EmployeeRepository,
    TeamRepository,
    TeamMemberRepository,
  ],
  exports: [
    EmployeeService,
    TeamService,
    TeamMemberService,
    EmployeeRepository,
    TeamRepository,
    TeamMemberRepository,
  ],
})
export class EmployeesModule {}
