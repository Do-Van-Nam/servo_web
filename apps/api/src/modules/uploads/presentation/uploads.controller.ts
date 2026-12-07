import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  MANAGEMENT_ROLES,
  PresignUploadRequestSchema,
  PresignUploadResponseSchema,
} from '@servo/contracts';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Roles } from '@/core/auth/decorators';
import { PresignUploadUseCase } from '../application/presign-upload.use-case';

class PresignUploadDto extends createZodDto(PresignUploadRequestSchema) {}
class PresignUploadResponseDto extends createZodDto(PresignUploadResponseSchema) {}

@ApiTags('uploads')
@Controller('uploads')
export class UploadsController {
  constructor(private readonly presign: PresignUploadUseCase) {}

  @Roles(...MANAGEMENT_ROLES)
  @Post('presign')
  @ZodResponse({ status: 201, type: PresignUploadResponseDto })
  create(@Body() body: PresignUploadDto) {
    return this.presign.execute(body);
  }
}
