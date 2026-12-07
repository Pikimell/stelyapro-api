import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
@Injectable()
export class DatabaseIndexService implements OnApplicationBootstrap {
  constructor(@InjectConnection() private readonly connection: Connection) {}
  async onApplicationBootstrap(): Promise<void> {
    // Unique indexes are correctness constraints, not an eventual background task.
    await Promise.all(
      this.connection.modelNames().map((name) => this.connection.model(name).init()),
    );
  }
}
