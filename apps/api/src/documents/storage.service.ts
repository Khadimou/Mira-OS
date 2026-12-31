import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

const URL_TTL = 300; // secondes

@Injectable()
export class StorageService {
  private readonly client: S3Client | null = null;
  private readonly bucket: string;

  constructor(private readonly config: ConfigService) {
    const region = this.config.get<string>('AWS_REGION');
    this.bucket = this.config.get<string>('S3_BUCKET') ?? '';
    // Les identifiants (AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY) sont lus
    // automatiquement par le SDK depuis l environnement.
    if (region && this.bucket) {
      this.client = new S3Client({ region });
    }
  }

  isEnabled(): boolean {
    return !!this.client && !!this.bucket;
  }

  private ensure(): void {
    if (!this.isEnabled()) {
      throw new BadRequestException(
        'Stockage S3 non configure sur le serveur (AWS_REGION + S3_BUCKET requis).',
      );
    }
  }

  buildKey(scope: string, id: string, fileName: string): string {
    const safe = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `${scope}/${id}/${Date.now()}-${randomUUID().slice(0, 8)}-${safe}`;
  }

  async getUploadUrl(key: string, contentType: string): Promise<string> {
    this.ensure();
    const cmd = new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType });
    return getSignedUrl(this.client!, cmd, { expiresIn: URL_TTL });
  }

  async getDownloadUrl(key: string): Promise<string> {
    this.ensure();
    const cmd = new GetObjectCommand({ Bucket: this.bucket, Key: key });
    return getSignedUrl(this.client!, cmd, { expiresIn: URL_TTL });
  }
}
