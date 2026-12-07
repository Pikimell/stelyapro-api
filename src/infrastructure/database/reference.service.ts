import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ClientSession, Connection } from 'mongoose';
import { objectId } from '../../common/persistence/resource.repository';

@Injectable()
export class ReferenceService {
  constructor(@InjectConnection() private readonly connection: Connection) {}
  async check(
    data: object,
    references: Record<string, string>,
    session?: ClientSession,
  ): Promise<void> {
    const values = data as Record<string, unknown>;
    for (const [field, model] of Object.entries(references)) {
      if (values[field] === undefined) continue;
      const id = objectId(String(values[field]));
      if (
        !(await this.connection
          .model(model)
          .exists({ _id: id })
          .session(session ?? null))
      )
        throw new BadRequestException(`${field} does not reference an existing ${model}`);
    }
  }
}
