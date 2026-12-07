import 'dotenv/config';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

@Module({
  imports: process.env.MONGODB_URI
    ? [MongooseModule.forRoot(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })]
    : [],
})
export class DatabaseModule {}
