interface Dated {
  id: string;
  createdAt: string;
}

/** Union of guest-cookie and account orders, newest first, without duplicates. */
export function mergeOrders<T extends Dated>(...lists: readonly (readonly T[] | undefined)[]): T[] {
  const byId = new Map<string, T>();
  for (const list of lists) for (const order of list ?? []) byId.set(order.id, order);
  return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
