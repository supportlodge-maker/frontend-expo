import { keepPreviousData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import type { Page } from '../api/types';
import { useToast } from '../ui/toast';
import { messageOf } from './client';

/**
 * One button press that calls the server. Shows `done` as a toast, refreshes the lists named in `refresh`,
 * and keeps the error so that a sheet can show it next to the button.
 */
export function useAction<A = void, R = unknown>(run: (input: A) => Promise<R>, options: {
  done?: string | ((result: R, input: A) => string | undefined);
  refresh?: string[];
  onDone?: (result: R, input: A) => void;
  /** Sheets cover the toast, so they show the error themselves. */
  inline?: boolean;
} = {}) {
  const client = useQueryClient();
  const toast = useToast();
  const mutation = useMutation({
    mutationFn: run,
    onSuccess: async (result, input) => {
      const text = typeof options.done === 'function' ? options.done(result, input) : options.done;
      if (text) toast.ok(text);
      options.onDone?.(result, input);
      await Promise.all((options.refresh ?? []).map((key) => client.invalidateQueries({ queryKey: [key] })));
    },
    onError: (error) => {
      if (!options.inline) toast.fail(error);
    },
  });
  return {
    run: (input: A) => {
      if (!mutation.isPending) mutation.mutate(input);
    },
    busy: mutation.isPending,
    input: mutation.variables,
    error: mutation.error ? messageOf(mutation.error) : null,
    reset: mutation.reset,
  };
}

export function useDebounced<V>(value: V, ms = 400): V {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** Seconds until the given time, counting down to zero. */
export function useCountdown(until: number | null): number {
  const left = () => (until === null ? 0 : Math.max(0, Math.ceil((until - Date.now()) / 1000)));
  const [seconds, setSeconds] = useState(left);
  useEffect(() => {
    setSeconds(left());
    if (until === null) return;
    const timer = setInterval(() => setSeconds(left()), 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [until]);
  return seconds;
}

/** A list the server gives in pages. `data` holds everything loaded so far; `more` loads the next page. */
export function usePaged<I>(key: unknown[], load: (page: number) => Promise<Page<I>>) {
  const query = useInfiniteQuery({
    queryKey: [...key, 'paged'], queryFn: ({ pageParam }) => load(pageParam), initialPageParam: 1, placeholderData: keepPreviousData,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
  const pages = query.data?.pages;
  return {
    data: pages ? { items: pages.flatMap((p) => p.items), total: pages[0]?.total ?? 0 } : undefined,
    error: query.error, isPending: query.isPending, refetch: query.refetch,
    more: query.hasNextPage ? () => void query.fetchNextPage() : null, loadingMore: query.isFetchingNextPage,
  };
}
