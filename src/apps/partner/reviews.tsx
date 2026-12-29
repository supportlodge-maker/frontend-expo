import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import type { Review } from '@/api/types';
import { dateTime, plural } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { LodgeChips, useLodges } from '@/features/partner/lodge';
import { Button, Card, Chip, Chips, Col, Empty, Field, Loaded, Meter, Notice, Page, Row, Sheet, Stars, T, TopBar } from '@/ui/kit';
import { color, radius, space } from '@/ui/theme';

const REPLIES = ['Thank you for staying with us. We hope to see you again.', 'Thank you for telling us. We are fixing this.', 'We are glad you liked it. Safe travels!'];

export default function Reviews() {
  const router = useRouter();
  const { lodge } = useLodges();
  const list = useQuery({ queryKey: ['reviews', lodge?.id], queryFn: () => api.owner.reviews(lodge?.id!), enabled: !!lodge });
  const [only, setOnly] = useState(false);
  const [open, setOpen] = useState<Review | null>(null);
  const [text, setText] = useState('');
  const send = useAction(() => api.owner.replyReview(open?.reviewId!, text.trim()), { refresh: ['reviews'], inline: true, done: 'Reply is public now', onDone: () => setOpen(null) });
  return (
    <Page header={<TopBar title="Guest reviews" onBack={() => router.back()} />} onRefresh={list.refetch} gap={space.m}>
      <LodgeChips />
      <Loaded query={list} empty={{ when: (d) => !d.length, icon: 'star-outline', title: 'No reviews yet', text: 'Guests can review after they check out.' }}>
        {(all) => {
          const average = all.reduce((n, r) => n + r.rating, 0) / all.length;
          const shown = only ? all.filter((r) => !r.ownerReply) : all;
          return (
            <>
              <Card><Row gap={space.l}>
                <Col style={{ alignItems: 'center' }}><T v="hero" style={{ fontSize: 36, lineHeight: 46 }}>{average.toFixed(1)}</T><Stars value={average} size={14} /><T v="label" c={color.slate}>{plural(all.length, 'review')}</T></Col>
                <Col grow gap={6}>{[5, 4, 3, 2, 1].map((n) => { const c = all.filter((r) => Math.round(r.rating) === n).length; return <Row key={n}><T v="label" style={{ width: 10 }}>{n}</T><View style={{ flex: 1 }}><Meter value={c / all.length} tint={color.gold} /></View><T v="label" c={color.slate} style={{ width: 20, textAlign: 'right' }}>{c}</T></Row>; })}</Col>
              </Row></Card>
              <Chips options={[{ value: 0, label: 'All' }, { value: 1, label: `Not answered (${all.filter((r) => !r.ownerReply).length})` }]} value={only ? 1 : 0} onChange={(v) => setOnly(v === 1)} />
              {shown.length ? shown.map((r) => (
                <Card key={r.reviewId} style={{ gap: 8 }}>
                  <Row><Col grow><T v="strong">{r.reviewerName}</T><T v="label" c={color.slate}>{dateTime(r.createdAt)}</T></Col><Stars value={r.rating} /></Row>
                  {r.comment ? <T>{r.comment}</T> : null}
                  {r.ownerReply ? <View style={{ backgroundColor: color.indigoTint, borderRadius: radius.m, padding: 12 }}><T v="label" c={color.royal}>Your reply</T><T v="small">{r.ownerReply}</T></View>
                    : <Button small kind="secondary" icon="reply" title="Reply" onPress={() => { send.reset(); setText(''); setOpen(r); }} />}
                </Card>
              )) : <Empty icon="check-circle-outline" title="All answered" text="Every review has your reply." />}
            </>
          );
        }}
      </Loaded>
      <Sheet open={!!open} title={`Reply to ${open?.reviewerName ?? ''}`} onClose={() => setOpen(null)}>
        <Row wrap>{REPLIES.map((r) => <Chip key={r} label={`${r.split(/[.!]/)[0]}`} onPress={() => setText(r)} />)}</Row>
        <Field label="Your reply, shown to all guests" value={text} onChange={setText} multiline maxLength={1000} />
        {send.error ? <Notice tone="bad">{send.error}</Notice> : null}
        <Button title="Post reply" busy={send.busy} disabled={!text.trim()} onPress={() => send.run()} />
      </Sheet>
    </Page>
  );
}
