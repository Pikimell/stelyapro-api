import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ClientSession, FilterQuery, HydratedDocument, Model, Types } from 'mongoose';
import { ResourceQueryDto, pageResult } from '../dto/pagination-query.dto';

export interface ResourceOptions {
  sort: string[];
  search?: string[];
  filters?: string[];
}

export function objectId(value: string): Types.ObjectId {
  if (!/^[a-f\d]{24}$/i.test(value)) throw new BadRequestException('Invalid ObjectId');
  return new Types.ObjectId(value);
}

/** Shared query mechanics only. Domain rules stay in feature services/workflows. */
export class ResourceRepository<T extends object> {
  constructor(
    readonly model: Model<T>,
    readonly options: ResourceOptions,
  ) {}

  async list(query: ResourceQueryDto, scope: FilterQuery<T> = {}) {
    if (!this.options.sort.includes(query.sortBy))
      throw new BadRequestException(`sortBy must be one of: ${this.options.sort.join(', ')}`);
    const filter: Record<string, unknown> = {};
    for (const key of [
      'status',
      'stage',
      'orderId',
      'customerId',
      'employeeId',
      'teamId',
      'warehouseId',
      'materialId',
      'categoryId',
      'type',
      'isActive',
    ] as const) {
      if (query[key] === undefined) continue;
      if (!this.options.filters?.includes(key))
        throw new BadRequestException(`Filter ${key} is not supported by this resource`);
      filter[key] = key.endsWith('Id') ? objectId(String(query[key])) : query[key];
    }
    if (query.search) {
      if (!this.options.search?.length)
        throw new BadRequestException('Text search is not supported by this resource');
      const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = this.options.search.map((field) => ({
        [field]: { $regex: escaped, $options: 'i' },
      }));
    }
    const combined = { $and: [filter, scope] } as FilterQuery<T>;
    const direction = query.sortOrder === 'asc' ? 1 : -1;
    const sort: Record<string, 1 | -1> = { [query.sortBy]: direction, _id: direction };
    // One aggregation gives count and items from the same query snapshot.
    const [result] = await this.model
      .aggregate<{ items: HydratedDocument<T>[]; total: { count: number }[] }>([
        { $match: combined },
        { $sort: sort },
        {
          $facet: {
            items: [{ $skip: (query.page - 1) * query.limit }, { $limit: query.limit }],
            total: [{ $count: 'count' }],
          },
        },
      ])
      .exec();
    return pageResult(result?.items ?? [], result?.total[0]?.count ?? 0, query);
  }

  async get(id: string, session?: ClientSession) {
    const doc = await this.model
      .findById(objectId(id))
      .session(session ?? null)
      .exec();
    if (!doc) throw new NotFoundException(`${this.model.modelName} not found`);
    return doc;
  }

  async create(data: object, session?: ClientSession): Promise<HydratedDocument<T>> {
    const [doc] = await this.model.create([data], { session });
    return doc;
  }

  async update(id: string, data: object, session?: ClientSession, condition: FilterQuery<T> = {}) {
    const doc = await this.model
      .findOneAndUpdate(
        { ...condition, _id: objectId(id) },
        { $set: data },
        { new: true, runValidators: true, session },
      )
      .exec();
    if (!doc) {
      await this.get(id, session);
      throw new ConflictException('Resource state changed; reload and retry');
    }
    return doc;
  }
}
