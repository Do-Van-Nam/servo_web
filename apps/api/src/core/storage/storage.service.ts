import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { AppConfig } from '@/core/config/app-config';

export interface PresignPutInput {
  key: string;
  contentType: string;
  /** Exact byte size the client will upload (signed into `Content-Length`). */
  size: number;
  expiresInSeconds?: number;
}

export interface PresignedPut {
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
  key: string;
  publicUrl: string;
  expiresAt: string;
}

/** S3-compatible object storage (RustFS in dev). Browsers upload directly with presigned URLs. */
@Injectable()
export class StorageService implements OnApplicationShutdown {
  private readonly client: S3Client;

  constructor(private readonly config: AppConfig) {
    const { env } = config;
    this.client = new S3Client({
      region: env.S3_REGION,
      ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT } : {}),
      forcePathStyle: env.S3_FORCE_PATH_STYLE,
      ...(env.S3_ACCESS_KEY && env.S3_SECRET_KEY
        ? { credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY } }
        : {}),
    });
  }

  async presignPut(input: PresignPutInput): Promise<PresignedPut> {
    const expiresIn = input.expiresInSeconds ?? 300;
    const command = new PutObjectCommand({
      Bucket: this.config.env.S3_BUCKET,
      Key: input.key,
      ContentType: input.contentType,
      ContentLength: input.size,
    });
    const uploadUrl = await getSignedUrl(this.client, command, { expiresIn });
    return {
      uploadUrl,
      method: 'PUT',
      headers: { 'Content-Type': input.contentType },
      key: input.key,
      publicUrl: this.publicUrl(input.key),
      expiresAt: new Date(Date.now() + expiresIn * 1_000).toISOString(),
    };
  }

  publicUrl(key: string): string {
    return `${this.config.env.S3_PUBLIC_URL.replace(/\/+$/, '')}/${key.replace(/^\/+/, '')}`;
  }

  onApplicationShutdown(): void {
    this.client.destroy();
  }
}
