'use client';

import {
  type DishPageDtoOutput,
  getMenuDishesQueryKey,
  menuDishes,
  menuRemove,
  menuRestore,
  uploadsCreate,
  useMenuCreate,
  useMenuStock,
  useMenuUpdate,
} from '@servo/api-client';
import { type InfiniteData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { type PresignedUpload } from '@/components/ui/file-upload';

export type AdminDish = DishPageDtoOutput['items'][number];
type Pages = InfiniteData<DishPageDtoOutput, string | undefined>;

const PAGE_SIZE = 50;
/** Prefix of every dish query (public menu pages included) — invalidated after any change. */
export const dishesRoot = getMenuDishesQueryKey()[0];
const adminKey = (categoryId: string | null, q: string) =>
  [dishesRoot, 'admin', { categoryId, q }] as const;

export interface DishFilter {
  categoryId: string | null;
  q: string;
}

/** Admin dish list with category / search filters and cursor "load more". */
export function useAdminDishes({ categoryId, q }: DishFilter) {
  return useInfiniteQuery({
    queryKey: adminKey(categoryId, q),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      menuDishes(
        {
          limit: PAGE_SIZE,
          ...(categoryId ? { categoryId } : {}),
          ...(q ? { q } : {}),
          ...(pageParam ? { cursor: pageParam } : {}),
        },
        { signal },
      ),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useInvalidateDishes() {
  const queryClient = useQueryClient();
  return useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [dishesRoot] });
  }, [queryClient]);
}

/** In-stock toggle, applied to every cached admin page immediately (rolled back on error). */
export function useToggleStock(onError: (error: unknown) => void) {
  const queryClient = useQueryClient();
  const invalidate = useInvalidateDishes();
  const patch = (id: string, inStock: boolean) => {
    queryClient.setQueriesData<Pages>({ queryKey: [dishesRoot, 'admin'] }, (data) =>
      data
        ? {
            ...data,
            pages: data.pages.map((p) => ({
              ...p,
              items: p.items.map((d) => (d.id === id ? { ...d, inStock } : d)),
            })),
          }
        : data,
    );
  };
  return useMenuStock({
    mutation: {
      onMutate: ({ id, data }) => {
        patch(id, data.inStock);
      },
      onError: (error, { id, data }) => {
        patch(id, !data.inStock);
        onError(error);
      },
      onSettled: invalidate,
    },
  });
}

export function useSaveDish() {
  return { create: useMenuCreate(), update: useMenuUpdate() };
}

export const dishActions = {
  remove: (id: string) => menuRemove(id),
  restore: (id: string) => menuRestore(id),
  presign: (file: File): Promise<PresignedUpload> =>
    uploadsCreate({
      purpose: 'dish-image',
      contentType: file.type as Parameters<typeof uploadsCreate>[0]['contentType'],
      size: file.size,
    }),
};
