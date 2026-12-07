import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StorageService } from '../../infrastructure/storage/storage.service';
import { ContentModule } from '../content/content.module';
import { MediaFileController } from './media.controller';
import { MediaPublicController } from './media.public.controller';
import { MediaFileRepository } from './media.repository';
import { MediaFileService } from './media.service';
import { MediaFile, MediaFileSchema } from './schemas/media-file.schema';

@Module({
  imports: [
    ContentModule,
    MongooseModule.forFeature([{ name: MediaFile.name, schema: MediaFileSchema }]),
  ],
  controllers: [MediaPublicController, MediaFileController],
  providers: [StorageService, MediaFileService, MediaFileRepository],
  exports: [MediaFileService, MediaFileRepository],
})
export class MediaModule {}
