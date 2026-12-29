import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { dateTime, plural } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { Screen } from '@/features/admin/pieces';
import { Button, Card, Chips, Loaded, Notice, Pill, Row, Stars, T } from '@/ui/kit';
import { ReasonSheet } from '@/ui/shared';
import { color, space } from '@/ui/theme';

export default function Reviews() {
  const [order, setOrder] = useState<'new' | 'reported'>('new');
  const reported = order === 'reported';
  const [hiding, setHiding] = useState<number | null>(null);
  const list = useQuery({ queryKey: ['reviews', reported], queryFn: () => api.admin.reviews(reported) });
  const hide = useAction((reason: string) => api.admin.hideReview(hiding ?? 0, reason), { inline: true, refresh: ['reviews'], done: 'Review hidden', onDone: () => setHiding(null) });
  return (
    <Screen title="Reviews" need={['SUPPORT_MANAGE']} onRefresh={list.refetch}>
      <Chips options={[{ value: 'new' as const, label: 'Newest' }, { value: 'reported' as const, label: 'Most reported' }]} value={order} onChange={setOrder} />
      <Loaded query={list} empty={{ when: (p) => !p.items.length, icon: 'star-outline', title: 'No reviews yet', text: 'Guests can write one after their stay.' }}>
        {(p) => p.items.map((r) => (
          <Card key={r.reviewId} style={{ gap: space.s }}>
            <Row><Stars value={r.rating} /><T v="small" c={color.slate} style={{ flex: 1 }}>{r.reviewerName}</T>{r.isHidden ? <Pill label="Hidden" /> : r.reportedCount ? <Pill tone="bad" label={`Reported ${plural(r.reportedCount, 'time')}`} /> : null}</Row>
            <T>{r.comment || 'No text, only stars.'}</T>
            {r.ownerReply ? <Notice tone="neutral" icon="reply">{r.ownerReply}</Notice> : null}
            <Row><T v="label" c={color.slate} style={{ flex: 1 }}>{dateTime(r.createdAt)}</T>{r.isHidden ? null : <Button small kind="danger" title="Hide" onPress={() => { hide.reset(); setHiding(r.reviewId); }} />}</Row>
          </Card>
        ))}
      </Loaded>
      <ReasonSheet open={hiding !== null} title="Hide this review?" text="Guests no longer see it, and the lodge's rating is worked out again. This cannot be undone. Hide only abuse, spam or fake reviews." confirm="Hide review" busy={hide.busy} error={hide.error} onClose={() => setHiding(null)} onConfirm={hide.run} />
    </Screen>
  );
}
