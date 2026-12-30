import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';

import type { LodgeDetail, OwnerLodge } from '../../api/types';
import { api } from '../../core/services';
import { useSession } from '../../core/session';
import { Chips, Empty, Loaded, Page, TopBar } from '../../ui/kit';
import type { Tone } from '../../ui/theme';

const Context = createContext<{ picked: number | null; pick: (id: number) => void } | null>(null);
/** The lodge chosen on one screen stays chosen on the others. */
export function LodgeProvider({ children }: { children: ReactNode }) {
  const [picked, pick] = useState<number | null>(null);
  const value = useMemo(() => ({ picked, pick }), [picked]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useLodges() {
  const context = useContext(Context);
  if (!context) throw new Error('useLodges needs a LodgeProvider');
  const list = useQuery({ queryKey: ['lodges'], queryFn: api.owner.lodges });
  const lodge = list.data?.find((l) => l.id === context.picked) ?? list.data?.[0] ?? null;
  return { list, lodge, pick: context.pick };
}
export const useLodgeDetail = (id: number | undefined) => useQuery({ queryKey: ['lodge', id], queryFn: () => api.owner.lodge(id!), enabled: id !== undefined });
export const useRoomTypes = (id: number | undefined) => useQuery({ queryKey: ['room-types', id], queryFn: () => api.owner.roomTypes(id!), enabled: id !== undefined });

/** Owners can do everything. Reception staff see what the owner allowed. */
export function useCan() {
  const { me } = useSession();
  // Reception logins carry their owner's profile too, so only the kind of account tells the two apart.
  const owner = me?.kind === 'OWNER';
  return { owner, can: (permission: 'VIEW_BOOKINGS' | 'CHECK_IN' | 'WALK_IN' | 'MANAGE_CALENDAR') => owner || (me?.permissions?.includes(permission) ?? true) };
}

export function LodgeChips({ onDark }: { onDark?: boolean }) {
  const { list, lodge, pick } = useLodges();
  if (!list.data || list.data.length < 2 || !lodge) return null;
  return <Chips options={list.data.map((l) => ({ value: l.id, label: l.name }))} value={lodge.id} onChange={pick} onDark={onDark} />;
}

export const lodgeTone = (status: string): Tone => (status === 'LIVE' ? 'good' : ['REJECTED', 'SUSPENDED'].includes(status) ? 'bad' : status === 'DRAFT' ? 'info' : 'warn');
const LODGE_STATUS: Record<string, string> = { LIVE: 'Live', DRAFT: 'Draft', PENDING_APPROVAL: 'Waiting for approval', REJECTED: 'Rejected', SUSPENDED: 'Suspended', OFFLINE: 'Offline' };
export const lodgeStatus = (status: string) => LODGE_STATUS[status] ?? status;

/** Page about the chosen lodge: title, lodge chips, loading and "no lodge yet" in one place. */
export function LodgePage({ title, children, footer, gap }: { title: string; children: (lodge: OwnerLodge, detail: LodgeDetail) => ReactNode; footer?: ReactNode; gap?: number }) {
  const router = useRouter();
  const { list, lodge } = useLodges();
  const detail = useLodgeDetail(lodge?.id);
  return (
    <Page gap={gap} footer={lodge && detail.data ? footer : undefined} header={<TopBar title={title} subtitle={lodge?.name} onBack={() => router.back()} />} onRefresh={() => Promise.all([list.refetch(), detail.refetch()])}>
      <LodgeChips />
      <Loaded query={list}>
        {(all) => lodge ? <Loaded query={detail}>{(d) => children(lodge, d)}</Loaded>
          : all.length ? null : <Empty icon="home-plus-outline" title="No lodge yet" text="Add your first lodge to start taking bookings." action="Add a lodge" onAction={() => router.push('/add-lodge')} />}
      </Loaded>
    </Page>
  );
}
