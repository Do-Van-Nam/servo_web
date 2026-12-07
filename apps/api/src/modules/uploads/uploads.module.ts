import { Module } from '@nestjs/common';
import { PresignUploadUseCase } from './application/presign-upload.use-case';
import { UploadsController } from './presentation/uploads.controller';

@Module({ controllers: [UploadsController], providers: [PresignUploadUseCase] })
export class UploadsModule {}
