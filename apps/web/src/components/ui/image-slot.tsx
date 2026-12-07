import Image from 'next/image';
import { cn } from '@/lib/utils';

export interface ImageSlotProps {
  src: string | null | undefined;
  alt: string;
  /** Placeholder text when there is no image ("ẢNH" / "PHOTO"). */
  placeholder: string;
  aspect?: '4/3' | '1/1';
  /** Container classes: size + radius, e.g. `size-14 rounded-tile`. */
  className?: string;
  /** `sizes` hint for responsive images. */
  sizes?: string;
  priority?: boolean;
}

/** Dish / hero image with the design's neutral placeholder when no photo exists. */
export function ImageSlot({
  src,
  alt,
  placeholder,
  aspect = '4/3',
  className,
  sizes = '(min-width: 1200px) 300px, (min-width: 640px) 45vw, 90vw',
  priority = false,
}: ImageSlotProps) {
  return (
    <div
      className={cn(
        'relative w-full overflow-hidden bg-surface-2',
        aspect === '4/3' ? 'aspect-4/3' : 'aspect-square',
        className,
      )}
    >
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} preload={priority} className="object-cover" />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full items-center justify-center text-micro font-bold uppercase tracking-label text-tertiary"
        >
          {placeholder}
        </div>
      )}
    </div>
  );
}
