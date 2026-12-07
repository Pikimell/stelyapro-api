import { BadRequestException, Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { ReferenceService } from '../../infrastructure/database/reference.service';
import {
  CreateStockMovementDto,
  CreateWarehouseDto,
  CreateWarehouseMaterialSettingDto,
  UpdateStockMovementDto,
  UpdateWarehouseDto,
  UpdateWarehouseMaterialSettingDto,
} from './dto/inventory.dto';
import {
  StockBalanceRepository,
  StockMovementRepository,
  WarehouseMaterialSettingRepository,
  WarehouseRepository,
} from './inventory.repository';

@Injectable()
export class WarehouseService {
  constructor(readonly repository: WarehouseRepository) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  create(data: CreateWarehouseDto) {
    return this.repository.create(data);
  }
  update(id: string, data: UpdateWarehouseDto) {
    return this.repository.update(id, data);
  }
}
@Injectable()
export class StockBalanceService {
  constructor(readonly repository: StockBalanceRepository) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
}
@Injectable()
export class WarehouseMaterialSettingService {
  constructor(
    readonly repository: WarehouseMaterialSettingRepository,
    private readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateWarehouseMaterialSettingDto) {
    await this.references.check(data, { warehouseId: 'Warehouse', materialId: 'Material' });
    return this.repository.create(data);
  }
  async update(id: string, data: UpdateWarehouseMaterialSettingDto) {
    if (data.materialId || data.warehouseId)
      throw new BadRequestException('Warehouse/material pair is immutable');
    return this.repository.update(id, data);
  }
}
@Injectable()
export class StockMovementService {
  constructor(
    readonly repository: StockMovementRepository,
    private readonly warehouses: WarehouseRepository,
    private readonly references: ReferenceService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  private async validate(data: CreateStockMovementDto) {
    await this.references.check(data, {
      warehouseId: 'Warehouse',
      orderId: 'Order',
      teamId: 'Team',
    });
    const warehouse = await this.warehouses.get(data.warehouseId);
    if (!warehouse.isActive) throw new BadRequestException('Warehouse is inactive');
    const ids = new Set<string>();
    for (const item of data.items) {
      await this.references.check(item, { materialId: 'Material' });
      if (ids.has(item.materialId)) throw new BadRequestException('Duplicate material in movement');
      ids.add(item.materialId);
      const amount = new Decimal(item.quantity);
      if (amount.isZero() || (data.type !== 'adjustment' && amount.isNegative()))
        throw new BadRequestException('Quantity must be positive except signed adjustments');
    }
  }
  async create(data: CreateStockMovementDto, createdBy: string) {
    await this.validate(data);
    return this.repository.create({ ...data, createdBy });
  }
  async update(id: string, data: UpdateStockMovementDto) {
    const previous = await this.get(id);
    const merged = {
      ...previous.toObject(),
      ...data,
      warehouseId: data.warehouseId ?? previous.warehouseId.toString(),
      orderId: data.orderId ?? previous.orderId?.toString(),
      teamId: data.teamId ?? previous.teamId?.toString(),
      items:
        data.items ??
        previous.items.map((item) => ({
          materialId: item.materialId.toString(),
          quantity: item.quantity.toString(),
          unitCost: item.unitCost.toString(),
        })),
    };
    await this.validate(merged);
    return this.repository.update(id, data, undefined, { status: 'draft' });
  }
}
