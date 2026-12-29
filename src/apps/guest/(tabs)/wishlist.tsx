import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Heart, Rating, useWishlist } from '@/features/guest/cards';
import { useSession } from '@/core/session';
import { SignInPrompt } from '@/features/guest/account';
import { LodgePicture } from '@/ui/brand';
import { Card, Col, Empty, Loaded, Page, Row, T, TopBar } from '@/ui/kit';
import { color, space } from '@/ui/theme';

export default function Wishlist() {
  const router = useRouter();
  const list = useWishlist();
  const { phase } = useSession();
  if (phase !== 'signedIn') return <Page header={<TopBar title="Wishlist" />}><SignInPrompt icon="heart-outline" title="Keep the lodges you like" text="Sign in, then tap the heart on any lodge to find it here." /></Page>;
  return (
    <Page header={<TopBar title="Wishlist" />} onRefresh={list.refetch} gap={space.m}>
      <Loaded query={list}>
        {(items) => items.length ? items.map((w) => (
          <Card key={w.lodgeId} pad={12} label={w.name} onPress={() => router.push({ pathname: '/lodge/[id]', params: { id: w.lodgeId } })}>
            <Row gap={space.m}><View style={{ width: 84 }}><LodgePicture seed={w.lodgeId} height={76} round={12} /></View><Col grow gap={2}><T v="strong" lines={1}>{w.name}</T><T v="small" c={color.slate}>{w.area}</T><Rating value={w.rating} /></Col><Heart plain lodgeId={w.lodgeId} /></Row>
          </Card>
        )) : <Empty icon="heart-outline" title="Nothing saved yet" text="Tap the heart on a lodge to keep it here." action="Find a stay" onAction={() => router.push('/search')} />}
      </Loaded>
    </Page>
  );
}
