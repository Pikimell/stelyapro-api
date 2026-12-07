import { BadRequestException, Injectable } from '@nestjs/common';
import { TransactionService } from '../../../infrastructure/database/transaction.service';
import { CustomerRepository } from '../../customers/customers.repository';
import { OrderRepository } from '../../orders/orders.repository';
import { OrderService } from '../../orders/orders.service';
import { ConvertLeadDto } from '../dto/leads.dto';
import { LeadRepository } from '../leads.repository';
@Injectable()
export class ConvertLeadWorkflow {
  constructor(
    private readonly transactions: TransactionService,
    private readonly leads: LeadRepository,
    private readonly customers: CustomerRepository,
    private readonly orders: OrderRepository,
    private readonly orderService: OrderService,
  ) {}
  execute(id: string, data: ConvertLeadDto) {
    return this.transactions.run(async (session) => {
      const lead = await this.leads.get(id, session);
      const existing = await this.orders.model.findOne({ leadId: lead._id }).session(session);
      if (existing) return existing;
      if (lead.status === 'lost' || lead.status === 'converted')
        throw new BadRequestException('Lead cannot be converted');
      const customer =
        data.customerId || lead.customerId?.toString()
          ? await this.customers.get(data.customerId ?? lead.customerId!.toString(), session)
          : await this.customers.create(
              { type: 'individual', name: lead.contactName, phone: lead.contactPhone },
              session,
            );
      const order = await this.orderService.create(
        {
          customerId: customer.id,
          city: data.city,
          streetAddress: data.streetAddress,
          apartment: data.apartment,
          source: lead.source,
        },
        session,
        id,
      );
      await this.leads.update(id, { status: 'converted', customerId: customer._id }, session, {
        status: lead.status,
      });
      return order;
    });
  }
}
