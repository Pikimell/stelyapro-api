import { BadRequestException, Injectable } from '@nestjs/common';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import { ChangeLeadStatusDto, CreateLeadDto, UpdateLeadDto } from './dto/leads.dto';
import { LeadRepository } from './leads.repository';
@Injectable()
export class LeadService {
  constructor(
    readonly repository: LeadRepository,
    private readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateLeadDto) {
    await this.references.check(data, { customerId: 'Customer', assignedTo: 'User' });
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateLeadDto) {
    await this.references.check(data, { customerId: 'Customer', assignedTo: 'User' });
    return this.repository.update(id, data, undefined, { status: { $ne: 'converted' } });
  }
  changeStatus(id: string, data: ChangeLeadStatusDto) {
    if (data.status === 'lost' && !data.lostReason)
      throw new BadRequestException('lostReason is required');
    return this.repository.update(id, data, undefined, { status: { $ne: 'converted' } });
  }
}
