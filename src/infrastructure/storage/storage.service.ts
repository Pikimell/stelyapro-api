import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable, ServiceUnavailableException } from '@nestjs/common';
@Injectable()
export class StorageService {
  private readonly client = new S3Client({ region: process.env.AWS_REGION ?? 'eu-central-1' });
  private bucket(): string {
    if (!process.env.S3_BUCKET)
      throw new ServiceUnavailableException('S3_BUCKET is not configured');
    return process.env.S3_BUCKET;
  }
  async uploadUrl(key: string, mimeType: string, size: number) {
    return getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucket(),
        Key: key,
        ContentType: mimeType,
        ContentLength: size,
      }),
      { expiresIn: 300 },
    );
  }
  async downloadUrl(key: string) {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({
        Bucket: this.bucket(),
        Key: key,
        ResponseContentDisposition: 'attachment',
      }),
      { expiresIn: 300 },
    );
  }
  async metadata(key: string) {
    try {
      return await this.client.send(new HeadObjectCommand({ Bucket: this.bucket(), Key: key }));
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      throw new ServiceUnavailableException('Object metadata could not be read from storage');
    }
  }
}
