import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import Decimal from 'decimal.js';
import { ClientSession, HydratedDocument, Types } from 'mongoose';
import { ResourceQueryDto, pageResult } from '../../common/dto/pagination-query.dto';
import { objectId } from '../../common/persistence/resource.repository';
import { bsonDecimal, decimal, money } from '../../common/types/money.type';
import { TransactionService } from '../../infrastructure/database/transaction.service';
import {
  CatalogItemRepository,
  MaterialRepository,
  ServiceRepository,
} from '../catalog/catalog.repository';
import { OrderRepository, RoomRepository } from '../orders/orders.repository';
import { CreateEstimateDto, EstimateItemDto, UpdateEstimateDto } from './dto/estimates.dto';
import { EstimateRepository } from './estimates.repository';
import { Estimate } from './schemas/estimate.schema';

@Injectable()
export class EstimateService {
  constructor(
    readonly repository: EstimateRepository,
    private readonly transactions: TransactionService,
    private readonly orders: OrderRepository,
    private readonly rooms: RoomRepository,
    private readonly catalog: CatalogItemRepository,
    private readonly materials: MaterialRepository,
    private readonly services: ServiceRepository,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async listForOrder(orderId: string, query: ResourceQueryDto) {
    await this.orders.get(orderId);
    return this.repository.list(query, { orderId: objectId(orderId) });
  }
  createForOrder(orderId: string, data: CreateEstimateDto, createdBy: string) {
    return this.transactions.run(async (session) => {
      const order = await this.orders.get(orderId, session);
      if (['completed', 'cancelled'].includes(order.stage))
        throw new BadRequestException('Order is closed');
      const updated = await this.orders.model.findByIdAndUpdate(
        orderId,
        { $inc: { estimateRevision: 1 } },
        { new: true, session },
      );
      if (new Decimal(data.discountAmount ?? '0').gt(0))
        throw new BadRequestException('Add items before a discount');
      return this.repository.create(
        { ...data, orderId, createdBy, version: updated!.estimateRevision },
        session,
      );
    });
  }
  private assertDraft(estimate: Estimate) {
    if (estimate.status !== 'draft')
      throw new BadRequestException('Only draft estimates may be edited');
  }
  private recalculate(estimate: HydratedDocument<Estimate>) {
    const subtotal = estimate.items.reduce(
      (sum, item) => sum.plus(decimal(item.lineTotal)),
      new Decimal(0),
    );
    const cost = estimate.items.reduce(
      (sum, item) => sum.plus(decimal(item.unitCost).mul(decimal(item.quantity))),
      new Decimal(0),
    );
    if (decimal(estimate.discountAmount).gt(subtotal))
      throw new BadRequestException('Discount exceeds subtotal');
    estimate.subtotal = bsonDecimal(money(subtotal));
    estimate.estimatedCost = bsonDecimal(money(cost));
    estimate.totalAmount = bsonDecimal(money(subtotal.minus(decimal(estimate.discountAmount))));
  }
  update(id: string, data: UpdateEstimateDto) {
    return this.transactions.run(async (session) => {
      const estimate = await this.repository.get(id, session);
      this.assertDraft(estimate);
      if (data.discountAmount !== undefined)
        estimate.discountAmount = bsonDecimal(data.discountAmount);
      if (data.validUntil !== undefined) estimate.validUntil = new Date(data.validUntil);
      if (data.currency !== undefined && data.currency !== estimate.currency)
        throw new BadRequestException('Currency is immutable');
      this.recalculate(estimate);
      return estimate.save({ session });
    });
  }
  async listItems(id: string, query: ResourceQueryDto) {
    const estimate = await this.get(id);
    const sortFields = [
      'createdAt',
      'updatedAt',
      'sortOrder',
      'name',
      'quantity',
      'unitPrice',
      'lineTotal',
    ];
    if (!sortFields.includes(query.sortBy))
      throw new BadRequestException(`sortBy must be one of: ${sortFields.join(', ')}`);
    for (const [key, value] of Object.entries(query))
      if (!['page', 'limit', 'sortBy', 'sortOrder', 'search'].includes(key) && value !== undefined)
        throw new BadRequestException(`Unsupported filter ${key}`);
    let items = [...estimate.items];
    if (query.search)
      items = items.filter((item) => item.name.toLowerCase().includes(query.search!.toLowerCase()));
    const field =
      query.sortBy === 'createdAt' || query.sortBy === 'updatedAt' ? 'sortOrder' : query.sortBy;
    const direction = query.sortOrder === 'asc' ? 1 : -1;
    items.sort((a, b) => {
      const av = a[field as keyof typeof a],
        bv = b[field as keyof typeof b];
      const result = ['quantity', 'unitPrice', 'lineTotal'].includes(field)
        ? decimal(av as Types.Decimal128).cmp(decimal(bv as Types.Decimal128))
        : typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
      return direction * (result || a._id.toString().localeCompare(b._id.toString()));
    });
    return pageResult(
      items.slice((query.page - 1) * query.limit, query.page * query.limit),
      items.length,
      query,
    );
  }
  private async snapshot(data: EstimateItemDto, orderId: Types.ObjectId, session: ClientSession) {
    if (!new Decimal(data.quantity).isPositive())
      throw new BadRequestException('Quantity must be positive');
    if (data.roomId) {
      const room = await this.rooms.get(data.roomId, session);
      if (!room.orderId.equals(orderId))
        throw new BadRequestException('Room belongs to another order');
    }
    let name = data.name,
      unit = data.unit,
      price = data.unitPrice,
      cost = data.unitCost;
    if (data.catalogItemId) {
      const catalog = await this.catalog.get(data.catalogItemId, session);
      if (!catalog.isActive) throw new BadRequestException('Catalog item is inactive');
      name = catalog.name;
      unit = catalog.unit;
      price = money(decimal(catalog.salePrice));
      let computed = new Decimal(0);
      for (const component of catalog.materials) {
        const material = await this.materials.get(component.materialId.toString(), session);
        computed = computed.plus(
          decimal(material.defaultPurchasePrice).mul(decimal(component.quantityPerUnit)),
        );
      }
      for (const component of catalog.services) {
        const service = await this.services.get(component.serviceId.toString(), session);
        computed = computed.plus(
          decimal(service.defaultLaborCost).mul(decimal(component.quantityPerUnit)),
        );
      }
      cost = money(computed);
    }
    if (!name || !unit || price === undefined || cost === undefined)
      throw new BadRequestException('Manual items require name, unit, unitPrice and unitCost');
    return {
      _id: new Types.ObjectId(),
      roomId: data.roomId ? objectId(data.roomId) : undefined,
      catalogItemId: data.catalogItemId ? objectId(data.catalogItemId) : undefined,
      name,
      unit,
      quantity: bsonDecimal(data.quantity),
      unitPrice: bsonDecimal(money(price)),
      unitCost: bsonDecimal(money(cost)),
      lineTotal: bsonDecimal(money(new Decimal(price).mul(data.quantity))),
      sortOrder: data.sortOrder ?? 0,
    };
  }
  setItem(id: string, data: EstimateItemDto, itemId?: string) {
    return this.transactions.run(async (session) => {
      const estimate = await this.repository.get(id, session);
      this.assertDraft(estimate);
      const snapshot = await this.snapshot(data, estimate.orderId, session);
      if (itemId) {
        objectId(itemId);
        const index = estimate.items.findIndex((item) => item._id.toString() === itemId);
        if (index < 0) throw new NotFoundException('Estimate item not found');
        estimate.items[index] = { ...snapshot, _id: objectId(itemId) };
      } else {
        if (estimate.items.length >= 200)
          throw new BadRequestException('Maximum 200 estimate items');
        estimate.items.push(snapshot);
      }
      this.recalculate(estimate);
      return estimate.save({ session });
    });
  }
  removeItem(id: string, itemId: string) {
    objectId(itemId);
    return this.transactions.run(async (session) => {
      const estimate = await this.repository.get(id, session);
      this.assertDraft(estimate);
      const remaining = estimate.items.filter((item) => item._id.toString() !== itemId);
      if (remaining.length === estimate.items.length)
        throw new NotFoundException('Estimate item not found');
      estimate.items = remaining;
      this.recalculate(estimate);
      return estimate.save({ session });
    });
  }
  async setStatus(id: string, status: string) {
    const estimate = await this.get(id);
    if (status === 'sent' && !estimate.items.length)
      throw new BadRequestException('Estimate has no items');
    return this.repository.update(id, { status }, undefined, {
      status: { $in: status === 'sent' ? ['draft'] : ['draft', 'sent'] },
    });
  }
}
