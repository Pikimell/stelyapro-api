import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ResourceQueryDto } from '../../common/dto/pagination-query.dto';
import { StorageService } from '../../infrastructure/storage/storage.service';
import { CreateMediaFileDto } from './dto/media.dto';
import { MediaFileRepository } from './media.repository';
@Injectable()
export class MediaFileService {
  constructor(
    readonly repository: MediaFileRepository,
    private readonly storage: StorageService,
  ) {}
  list(query: ResourceQueryDto) {
    return this.repository.list(query);
  }
  get(id: string) {
    return this.repository.get(id);
  }
  async create(data: CreateMediaFileDto, uploadedBy: string) {
    if (
      !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(data.mimeType) ||
      data.sizeBytes < 1 ||
      data.sizeBytes > 20 * 1024 * 1024
    )
      throw new BadRequestException(
        'Supported types: JPEG, PNG, WebP, PDF; maximum size is 20 MiB',
      );
    const storageKey = `uploads/${randomUUID()}`;
    const uploadUrl = await this.storage.uploadUrl(storageKey, data.mimeType, data.sizeBytes);
    const file = await this.repository.create({ ...data, storageKey, uploadedBy });
    return {
      file,
      uploadUrl,
      expiresIn: 300,
      method: 'PUT',
      headers: { 'Content-Type': data.mimeType, 'Content-Length': String(data.sizeBytes) },
    };
  }
  async confirm(id: string) {
    const file = await this.get(id);
    if (file.status === 'ready') return file;
    const metadata = await this.storage.metadata(file.storageKey);
    if (metadata.ContentLength !== file.sizeBytes || metadata.ContentType !== file.mimeType)
      throw new BadRequestException('Uploaded object does not match declared metadata');
    return this.repository.update(id, { status: 'ready' });
  }
  async download(id: string) {
    const file = await this.get(id);
    if (file.status !== 'ready') throw new BadRequestException('File is not ready');
    return { url: await this.storage.downloadUrl(file.storageKey), expiresIn: 300 };
  }
}
