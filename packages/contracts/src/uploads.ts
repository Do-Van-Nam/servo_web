import { z } from 'zod';

export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const UPLOAD_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const;

export const PresignUploadRequestSchema = z.object({
  purpose: z.enum(['dish-image']),
  contentType: z.enum(UPLOAD_IMAGE_TYPES),
  size: z.number().int().min(1).max(UPLOAD_MAX_BYTES),
});
export type PresignUploadRequest = z.infer<typeof PresignUploadRequestSchema>;

export const PresignUploadResponseSchema = z.object({
  uploadUrl: z.url(),
  method: z.literal('PUT'),
  headers: z.record(z.string(), z.string()),
  key: z.string(),
  publicUrl: z.url(),
  expiresAt: z.string(),
});
export type PresignUploadResponse = z.infer<typeof PresignUploadResponseSchema>;
