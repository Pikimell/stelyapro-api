import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, PipelineStage } from 'mongoose';
import { PaginationQueryDto, pageResult } from '../../common/dto/pagination-query.dto';
@Injectable()
export class ReportingRepository {
  constructor(@InjectConnection() readonly connection: Connection) {}
  async paginate(
    model: string,
    pipeline: PipelineStage[],
    query: PaginationQueryDto,
    allowedSort: string[],
  ) {
    if (!allowedSort.includes(query.sortBy))
      throw new BadRequestException(`sortBy must be one of: ${allowedSort.join(', ')}`);
    const direction = query.sortOrder === 'asc' ? 1 : -1;
    const [result] = await this.connection
      .model(model)
      .aggregate<{ items: Record<string, unknown>[]; total: { count: number }[] }>([
        ...pipeline,
        { $sort: { [query.sortBy]: direction, _id: direction } },
        {
          $facet: {
            items: [{ $skip: (query.page - 1) * query.limit }, { $limit: query.limit }],
            total: [{ $count: 'count' }],
          },
        },
      ]);
    return pageResult(result?.items ?? [], result?.total[0]?.count ?? 0, query);
  }
}
