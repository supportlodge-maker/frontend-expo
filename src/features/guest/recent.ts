import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { phoneList } from '../../core/storage';

export interface RecentLodge { id: number; name: string; area: string; rating: number }
export const putFirst = <V>(list: V[], item: V, same: (a: V, b: V) => boolean, max: number) => [item, ...list.filter((x) => !same(x, item))].slice(0, max);

/** Lodges opened and words searched on this phone. Nothing is sent to the server. */
function useRecent<V>(name: string, same: (a: V, b: V) => boolean, max: number) {
  const client = useQueryClient();
  const key = `recent-${name}`;
  const list = useQuery({ queryKey: [key], queryFn: () => phoneList.read<V>(name), staleTime: Infinity });
  const add = useCallback(async (item: V) => {
    const next = putFirst(await phoneList.read<V>(name), item, same, max);
    await phoneList.write(name, next);
    client.setQueryData([key], next);
  }, [client, key, name, same, max]);
  const clear = useCallback(async () => {
    await phoneList.clear(name);
    client.setQueryData([key], []);
  }, [client, key, name]);
  return { items: list.data ?? [], add, clear };
}

const sameLodge = (a: RecentLodge, b: RecentLodge) => a.id === b.id;
const sameWord = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
export const useRecentLodges = () => useRecent<RecentLodge>('lodges', sameLodge, 8);
export const useRecentSearches = () => useRecent<string>('searches', sameWord, 6);
