'use client';

import {
  getTablesListQueryKey,
  getTablesQrSvgUrl,
  resolveApiUrl,
  type TableListDtoOutput,
  tablesRemove,
  tablesRestore,
  useTablesCreate,
  useTablesList,
  useTablesRotateQr,
  useTablesUpdate,
} from '@servo/api-client';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

export type AdminTable = TableListDtoOutput[number];

export function useTables(initialData?: TableListDtoOutput) {
  return useTablesList({ query: initialData ? { initialData } : {} });
}

export function useInvalidateTables() {
  const queryClient = useQueryClient();
  return useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: getTablesListQueryKey() });
  }, [queryClient]);
}

export function useSaveTable() {
  return { create: useTablesCreate(), update: useTablesUpdate() };
}

export { useTablesRotateQr };

/** Short non-reversible fingerprint of the QR token (cache key without leaking the token). */
const fingerprint = (token: string) => {
  let h = 5381;
  for (let i = 0; i < token.length; i++) h = ((h << 5) + h + token.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};

/** QR image URL; the token fingerprint busts the browser cache after a rotation. */
export const qrSvgUrl = (table: Pick<AdminTable, 'id' | 'qrToken'>) =>
  `${resolveApiUrl(getTablesQrSvgUrl(table.id))}?v=${fingerprint(table.qrToken)}`;

/** Downloads the QR SVG with the session cookie. */
export async function downloadQr(table: Pick<AdminTable, 'id' | 'qrToken' | 'name'>) {
  const res = await fetch(qrSvgUrl(table), { credentials: 'include' });
  if (!res.ok) throw new Error(`QR download failed (${res.status})`);
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = `servo-table-${table.name}.svg`;
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1_000);
}

export const tableActions = {
  remove: (id: string) => tablesRemove(id),
  restore: (id: string) => tablesRestore(id),
};
