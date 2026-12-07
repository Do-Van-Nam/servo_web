import { Injectable } from '@nestjs/common';
import { type PresignUploadRequest, type PresignUploadResponse } from '@servo/contracts';
import { uuidv7 } from 'uuidv7';
import { StorageService } from '@/core/storage/storage.service';
import { uploadKey } from '../domain/upload-key';

/** Issues a short-lived presigned PUT; size and content type are signed into the URL. */
@Injectable()
export class PresignUploadUseCase {
  constructor(private readonly storage: StorageService) {}

  execute(input: PresignUploadRequest): Promise<PresignUploadResponse> {
    return this.storage.presignPut({
      key: uploadKey(input.purpose, input.contentType, uuidv7()),
      contentType: input.contentType,
      size: input.size,
    });
  }
}
