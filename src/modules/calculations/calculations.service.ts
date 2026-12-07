import { BadRequestException, Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { decimal, money, quantity } from '../../common/types/money.type';
import { CalculationsRepository } from './calculations.repository';
import { CalculateDto } from './dto/calculations.dto';
@Injectable()
export class CalculationsService {
  constructor(private readonly repository: CalculationsRepository) {}
  async calculate(data: CalculateDto) {
    const items = [];
    let total = new Decimal(0);
    for (const input of data.items) {
      const item = await this.repository.catalog.get(input.catalogItemId);
      if (!item.isActive || item.calculationBasis === 'manual')
        throw new BadRequestException('Catalog item is not available for public calculation');
      const amount =
        item.calculationBasis === 'area'
          ? input.areaM2
          : item.calculationBasis === 'perimeter'
            ? input.perimeterM
            : input.quantity;
      if (!amount || !new Decimal(amount).isPositive())
        throw new BadRequestException(`Provide a positive ${item.calculationBasis} value`);
      const lineTotal = money(decimal(item.salePrice).mul(amount));
      total = total.plus(lineTotal);
      items.push({
        catalogItemId: item.id,
        name: item.name,
        unit: item.unit,
        quantity: quantity(amount),
        unitPrice: money(decimal(item.salePrice)),
        lineTotal,
      });
    }
    return {
      currency: 'UAH',
      items,
      totalAmount: money(total),
      preliminary: true,
      calculatedAt: new Date(),
    };
  }
}
