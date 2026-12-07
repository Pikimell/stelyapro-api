import 'dotenv/config';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';

@Module({
  imports: process.env.MONGODB_URI
    ? [MongooseModule.forRoot(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 })]
    : [],
  controllers: [AppController],
})
export class AppModule {}
