'use client';

import { UPLOAD_IMAGE_TYPES, UPLOAD_MAX_BYTES } from '@servo/contracts';
import { ImagePlus } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { ImageSlot } from './image-slot';

/** Presigned PUT target returned by the caller (`POST /uploads/presign` in practice). */
export interface PresignedUpload {
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
  key: string;
  publicUrl: string;
}

export type UploadErrorReason = 'type' | 'size' | 'failed';

export interface FileUploadProps {
  /** Current image URL (preview). */
  value: string | null;
  /** Called with the uploaded object key + public URL, or `null` when removed. */
  onChange: (value: { key: string; url: string } | null) => void;
  /** Asks the API for a presigned URL. Components never call the API themselves. */
  presign: (file: File) => Promise<PresignedUpload>;
  onError?: (reason: UploadErrorReason, error?: unknown) => void;
  labels: {
    upload: string;
    change: string;
    remove: string;
    uploading: string;
    hint: string;
    placeholder: string;
  };
  alt: string;
  accept?: readonly string[];
  maxBytes?: number;
  disabled?: boolean;
  className?: string;
}

/**
 * Image picker with direct-to-storage upload: validate type/size → `presign(file)` →
 * `PUT` the bytes to the presigned URL → report `{ key, url }`.
 */
export function FileUpload({
  value,
  onChange,
  presign,
  onError,
  labels,
  alt,
  accept = UPLOAD_IMAGE_TYPES,
  maxBytes = UPLOAD_MAX_BYTES,
  disabled = false,
  className,
}: FileUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    if (!accept.includes(file.type)) {
      onError?.('type');
      return;
    }
    if (file.size > maxBytes) {
      onError?.('size');
      return;
    }
    setUploading(true);
    try {
      const target = await presign(file);
      const res = await fetch(target.uploadUrl, {
        method: target.method,
        headers: target.headers,
        body: file,
      });
      if (!res.ok) throw new Error(`Upload failed with status ${res.status}`);
      onChange({ key: target.key, url: target.publicUrl });
    } catch (error) {
      onError?.('failed', error);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className={cn('flex items-center gap-4', className)}>
      <ImageSlot
        src={value}
        alt={alt}
        placeholder={labels.placeholder}
        aspect="1/1"
        className="size-20 shrink-0 rounded-tile"
        sizes="80px"
      />
      <div className="flex flex-col gap-2">
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept.join(',')}
          className="sr-only"
          disabled={disabled || uploading}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={uploading}
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? null : <ImagePlus aria-hidden className="size-4" />}
            {uploading ? labels.uploading : value ? labels.change : labels.upload}
          </Button>
          {value && !uploading ? (
            <Button
              variant="danger"
              size="sm"
              disabled={disabled}
              onClick={() => {
                onChange(null);
              }}
            >
              {labels.remove}
            </Button>
          ) : null}
        </div>
        <label htmlFor={inputId} className="text-caption text-secondary">
          {labels.hint}
        </label>
      </div>
    </div>
  );
}
