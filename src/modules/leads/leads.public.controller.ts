import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/roles.decorator';
import { CalculationsService } from '../calculations/calculations.service';
import { PublicLeadDto } from './dto/public-lead.dto';
import { LeadService } from './leads.service';
@Public()
@ApiTags('public')
@Controller('api/v1/public/leads')
export class LeadsPublicController {
  constructor(
    private readonly leads: LeadService,
    private readonly calculations: CalculationsService,
  ) {}
  @Post() async create(@Body() data: PublicLeadDto) {
    const calculatorSnapshot = data.calculation
      ? await this.calculations.calculate(data.calculation)
      : undefined;
    const lead = await this.leads.repository.create({
      contactName: data.contactName,
      contactPhone: data.contactPhone,
      roomDescription: data.roomDescription,
      source: 'website',
      calculatorSnapshot,
    });
    return { id: lead.id, status: lead.status };
  }
}
