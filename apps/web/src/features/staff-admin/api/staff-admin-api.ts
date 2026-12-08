'use client';

import {
  getStaffListQueryKey,
  staffRemove,
  staffRestore,
  type StaffListDtoOutput,
  useStaffCreate,
  useStaffList,
  useStaffUpdate,
} from '@servo/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

export type StaffMember = StaffListDtoOutput['items'][number];

/** Full staff list (small, unpaginated); filtered client-side by search. */
export function useStaff(initialData?: StaffListDtoOutput) {
  return useStaffList(undefined, { query: initialData ? { initialData } : {} });
}

export function useInvalidateStaff() {
  const queryClient = useQueryClient();
  return useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: [getStaffListQueryKey()[0]] });
  }, [queryClient]);
}

export function useSaveStaff() {
  return { create: useStaffCreate(), update: useStaffUpdate() };
}

export const staffActions = {
  remove: (id: string) => staffRemove(id),
  restore: (id: string) => staffRestore(id),
};
