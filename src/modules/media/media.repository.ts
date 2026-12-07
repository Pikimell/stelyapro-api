import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ResourceRepository } from '../../common/persistence/resource.repository';
import { MediaFile } from './schemas/media-file.schema';

@Injectable()
export class MediaFileRepository extends ResourceRepository<MediaFile> {
  constructor(@InjectModel(MediaFile.name) model: Model<MediaFile>) {
    super(model, {
      sort: ['createdAt', 'updatedAt', 'originalName', 'sizeBytes'],
      search: ['originalName'],
      filters: ['status'],
    });
  }
}
