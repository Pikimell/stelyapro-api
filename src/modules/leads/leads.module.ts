import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CalculationsModule } from '../calculations/calculations.module';
import { CustomersModule } from '../customers/customers.module';
import { OrdersModule } from '../orders/orders.module';
import { LeadController } from './leads.controller';
import { LeadsPublicController } from './leads.public.controller';
import { LeadRepository } from './leads.repository';
import { LeadService } from './leads.service';
import { Lead, LeadSchema } from './schemas/lead.schema';
import { ConvertLeadWorkflow } from './workflows/convert-lead.workflow';

@Module({
  imports: [
    CustomersModule,
    OrdersModule,
    CalculationsModule,
    MongooseModule.forFeature([{ name: Lead.name, schema: LeadSchema }]),
  ],
  controllers: [LeadsPublicController, LeadController],
  providers: [ConvertLeadWorkflow, LeadService, LeadRepository],
  exports: [LeadService, LeadRepository],
})
export class LeadsModule {}
