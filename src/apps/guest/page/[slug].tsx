import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ApiError } from '@/core/client';
import { htmlBlocks } from '@/core/html';
import { api } from '@/core/services';
import { Card, InfoRow, Loaded, Notice, Page, T, TopBar } from '@/ui/kit';
import { useConfig } from '@/ui/shared';
import { space } from '@/ui/theme';

const NAMES: Record<string, string> = { terms: 'Terms of service', privacy: 'Privacy policy', cancellation: 'Cancellation and refunds' };

/** The same pages as the website. The platform team edits them in the admin app. */
export default function SitePage() {
  const router = useRouter();
  const slug = String(useLocalSearchParams<{ slug: string }>().slug);
  const config = useConfig();
  const page = useQuery({
    queryKey: ['page', slug], staleTime: 3_600_000,
    queryFn: () => api.common.page(slug).catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }),
  });
  return (
    <Page header={<TopBar title={page.data?.title ?? NAMES[slug] ?? 'Kailash Stays'} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      {slug === 'cancellation' ? (
        <Card>
          {(config.data?.cancellationSlabs ?? []).map((s) => <InfoRow key={s.hoursBefore} label={s.hoursBefore ? `More than ${s.hoursBefore} hours before check-in` : 'Later, until check-in time'} value={`${s.refundPct}% refund`} />)}
          <InfoRow label="After check-in time, or a no-show" value="No refund" />
          <InfoRow label="The lodge rejects your booking" value="Full refund" />
        </Card>
      ) : null}
      <Loaded query={page} rows={1}>
        {(p) => p ? <Card style={{ gap: space.m }}>{htmlBlocks(p.htmlContent).map((b, i) => <T key={i} v={b.heading ? 'heading' : 'body'}>{b.text}</T>)}</Card>
          : slug === 'cancellation' ? null : <Notice tone="neutral" icon="file-document-outline">SRR Smart Solutions Pvt. Ltd. has not published this page yet. Contact support for a copy.</Notice>}
      </Loaded>
    </Page>
  );
}
