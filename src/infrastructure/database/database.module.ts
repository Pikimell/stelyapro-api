import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import 'dotenv/config';
import { DatabaseIndexService } from './database-index.service';
import { ReferenceService } from './reference.service';
import { TransactionService } from './transaction.service';

@Global()
@Module({
  imports: [
    MongooseModule.forRootAsync({
      useFactory: () => {
        if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
        return {
          uri: process.env.MONGODB_URI,
          serverSelectionTimeoutMS: 5000,
          retryAttempts: 0,
          autoIndex: true,
        };
      },
    }),
  ],
  providers: [TransactionService, ReferenceService, DatabaseIndexService],
  exports: [MongooseModule, TransactionService, ReferenceService],
})
export class DatabaseModule {}
