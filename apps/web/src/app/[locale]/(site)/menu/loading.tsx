import { Skeleton } from '@/components/ui/feedback';
import { DishGridSkeleton } from '@/features/menu';

export default function Loading() {
  return (
    <div
      className="mx-auto flex max-w-site flex-col gap-6 px-5 pt-8 wide:px-8 wide:pt-12"
      aria-busy="true"
    >
      <Skeleton className="h-10 w-56 rounded-field" />
      <Skeleton className="h-10 w-full rounded-pill" />
      <DishGridSkeleton />
    </div>
  );
}
