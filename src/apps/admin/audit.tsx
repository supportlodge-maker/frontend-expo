import { useInfiniteQuery } from '@tanstack/react-query';

import { dateTime, words } from '@/core/format';
import { api } from '@/core/services';
import { Screen } from '@/features/admin/pieces';
import { Button, Card, Col, Empty, Loaded, T } from '@/ui/kit';
import { color, space } from '@/ui/theme';

export default function Audit() {
  const log = useInfiniteQuery({ queryKey: ['audit', 'all'], queryFn: ({ pageParam }) => api.admin.audit(pageParam), initialPageParam: 1, getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined) });
  return (
    <Screen title="Activity log" need={['STAFF_MANAGE']} onRefresh={log.refetch}>
      <Loaded query={log}>
        {(d) => {
          const rows = d.pages.flatMap((p) => p.items);
          return rows.length ? <Card style={{ gap: space.l }}>{rows.map((a) => <Col key={a.id}><T v="strong">{words(a.action)}</T><T v="small" c={color.slate}>{[a.detail || a.entity, a.entityId && `no. ${a.entityId}`].filter(Boolean).join(' · ')}</T><T v="label" c={color.slate}>{words(a.actor)} · {dateTime(a.at)}</T></Col>)}</Card> : <Empty icon="history" title="No activity yet" text="Every decision and change is listed here." />;
        }}
      </Loaded>
      {log.hasNextPage ? <Button kind="secondary" title="Show older" busy={log.isFetchingNextPage} onPress={() => { void log.fetchNextPage(); }} /> : null}
    </Screen>
  );
}
