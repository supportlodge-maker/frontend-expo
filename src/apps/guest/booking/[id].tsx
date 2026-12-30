import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Share, View } from 'react-native';

import { bookingStatus, bookingSteps, calendarLink, canCancel, hasInvoice, paymentLabel, tripText } from '@/core/booking';
import { callPhone, directionsTo, openUrl, sendMail, shareFile } from '@/core/device';
import { clock12, dayLabel, daysBetween, money, plural, today } from '@/core/format';
import { useAction } from '@/core/hooks';
import { api } from '@/core/services';
import { Button, Card, Chip, Col, Divider, Field, Icon, InfoRow, Loaded, Loading, Notice, Page, Pill, Row, Section, Sheet, Stars, T, Timeline, TopBar } from '@/ui/kit';
import { color, space, tones } from '@/ui/theme';
import { useToast } from '@/ui/toast';

/** The backend takes reviews for this long after check-out. */
const REVIEW_DAYS = 60;
const REASONS = ['Plans changed', 'Found another place', 'Booked by mistake', 'Travel cancelled'];

export default function BookingPage() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; fresh?: string }>();
  const id = Number(params.id);
  const [sheet, setSheet] = useState<'cancel' | 'review' | null>(null);
  const [reason, setReason] = useState(REASONS[0]!);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const query = useQuery({ queryKey: ['booking', id], queryFn: () => api.guest.booking(id) });
  const lodge = useQuery({ queryKey: ['lodge', query.data?.lodgeId], queryFn: () => api.guest.lodge(query.data?.lodgeId!), enabled: !!query.data });
  const toast = useToast();
  const preview = useQuery({ queryKey: ['cancel-preview', id], queryFn: () => api.guest.cancelPreview(id), enabled: sheet === 'cancel', staleTime: 0, gcTime: 0 });
  const close = () => setSheet(null);
  const cancel = useAction(() => api.guest.cancel(id, reason), {
    refresh: ['booking', 'bookings', 'rooms'], inline: true, onDone: close,
    done: (b) => (b.refundPaise > 0 ? `Cancelled. ${money(b.refundPaise)} is on its way back to you.` : 'Booking cancelled.'),
  });
  const mine = query.data?.review;
  const review = useAction(() => (mine ? api.guest.editReview(mine.reviewId, stars, comment.trim()) : api.guest.review(id, stars, comment.trim())), {
    done: mine ? 'Review updated.' : 'Thank you for your review.', refresh: ['booking', 'bookings', 'reviews', 'lodge'], inline: true, onDone: close,
  });
  const rate = () => { setStars(mine?.rating ?? 5); setComment(mine?.comment ?? ''); review.reset(); setSheet('review'); };
  const invoice = useAction((no: string) => api.guest.invoice(id).then((bytes) => shareFile(`Invoice-${no}.pdf`, 'application/pdf', bytes)));

  return (
    <Page header={<TopBar title="Booking" subtitle={query.data?.bookingNo} onBack={() => router.back()} />} onRefresh={query.refetch}>
      <Loaded query={query}>
        {(b) => {
          const s = bookingStatus(b);
          const t = tones[s.tone];
          const steps = bookingSteps(b);
          return (
            <>
              {params.fresh ? (
                <Card style={{ alignItems: 'center', gap: 6, backgroundColor: t.bg }}>
                  <Icon name={b.status === 'CONFIRMED' ? 'check-decagram' : 'clock-check-outline'} size={48} tint={t.fg} />
                  <T v="title" center>{b.status === 'CONFIRMED' && !b.needsAcceptance ? 'Your stay is booked' : 'We have your booking'}</T>
                  <T center>{b.status === 'CONFIRMED' && !b.needsAcceptance ? 'Show this booking and a photo ID at the desk.' : 'We will notify you here as soon as it is confirmed.'}</T>
                </Card>
              ) : null}
              <Card style={{ gap: 4 }}>
                <Row style={{ justifyContent: 'space-between' }}><Pill label={s.label} tone={s.tone} /><Button small kind="quiet" icon="content-copy" title={b.bookingNo} onPress={() => { void Clipboard.setStringAsync(b.bookingNo).then(() => toast.ok('Booking number copied')); }} /></Row>
                <T v="title">{b.lodgeName ?? 'Your lodge'}</T>
                <T c={color.slate}>{b.roomTypeName}</T>
                <Row style={{ backgroundColor: color.paper, borderRadius: 12, padding: 12, marginVertical: 8 }}>
                  <Col grow><T v="label" c={color.slate}>Check-in</T><T v="strong">{dayLabel(b.checkIn)}</T><T v="label" c={color.slate}>{lodge.data ? `from ${clock12(lodge.data.checkInTime)}` : ''}</T></Col>
                  <Pill tone="info" label={plural(b.nights, 'night')} />
                  <Col grow style={{ alignItems: 'flex-end' }}><T v="label" c={color.slate}>Check-out</T><T v="strong">{dayLabel(b.checkOut)}</T><T v="label" c={color.slate}>{lodge.data ? `by ${clock12(lodge.data.checkOutTime)}` : ''}</T></Col>
                </Row>
                <T v="small" c={color.slate}>{plural(b.rooms, 'room')}, {plural(b.guests, 'guest')} · {b.guestName}</T>
                {canCancel(b) ? (
                  <Row style={{ marginTop: 8 }}>
                    <Button grow small kind="secondary" icon="calendar-plus" title="Calendar" onPress={() => openUrl(calendarLink(b))} />
                    <Button grow small kind="secondary" icon="share-variant-outline" title="Share" onPress={() => { void Share.share({ message: tripText(b) }).catch(() => undefined); }} />
                  </Row>
                ) : null}
              </Card>
              {steps.length ? <Card><Timeline steps={steps} /></Card> : null}

              {b.contact ? (
                <Section title={b.contact.heading}>
                  <Card style={{ gap: space.m }}>
                    <Col><T v="strong">{b.contact.name}</T><T c={color.slate}>{[b.contact.address, b.contact.landmark].filter(Boolean).join(', ')}</T>{b.contact.hours ? <T v="small" c={color.slate}>{b.contact.hours}</T> : null}</Col>
                    {b.contact.note ? <Notice tone="info" icon="information-outline">{b.contact.note}</Notice> : null}
                    <Row>
                      <Button grow small kind="secondary" icon="directions" title="Map" onPress={() => directionsTo(b.contact!)} />
                      {b.contact.phone ? <Button grow small kind="secondary" icon="phone-outline" title="Call" onPress={() => callPhone(b.contact?.phone!)} /> : null}
                      {b.contact.email ? <Button grow small kind="secondary" icon="email-outline" title="Email" onPress={() => sendMail(b.contact?.email!)} /> : null}
                    </Row>
                  </Card>
                </Section>
              ) : null}

              <Section title="Payment">
                <Card>
                  <InfoRow label="Room charges" value={money(b.subtotalPaise)} />
                  {b.discountPaise > 0 ? <InfoRow label={b.couponCode ? `Discount (${b.couponCode})` : 'Discount'} value={`−${money(b.discountPaise)}`} tint={color.green} /> : null}
                  <InfoRow label="GST" value={money(b.gstPaise)} />
                  {b.surchargePaise > 0 ? <InfoRow label="Pay-at-hotel fee" value={money(b.surchargePaise)} /> : null}
                  <Divider />
                  <InfoRow bold label="Total" value={money(b.totalPaise)} />
                  <InfoRow label="Status" value={paymentLabel(b.paymentStatus)} />
                  {b.amountDueAtHotelPaise > 0 && canCancel(b) ? <InfoRow label="To pay at the hotel" value={money(b.amountDueAtHotelPaise)} tint={color.saffron} /> : null}
                  {b.refundPaise > 0 ? <InfoRow label="Refund" value={money(b.refundPaise)} tint={color.green} /> : null}
                </Card>
              </Section>

              {b.status === 'COMPLETED' && !b.reviewed && daysBetween(b.checkOut, today()) <= REVIEW_DAYS ? <Button icon="star-outline" title="Rate your stay" onPress={rate} /> : null}
              {b.review ? (
                <Section title="Your review">
                  <Card style={{ gap: 8 }}>
                    <Row><Stars value={b.review.rating} size={22} /><View style={{ flex: 1 }} /><Button small kind="secondary" icon="pencil-outline" title="Edit" onPress={rate} /></Row>
                    {b.review.comment ? <T>{b.review.comment}</T> : null}
                    {b.review.ownerReply ? <Notice tone="neutral" icon="reply">Reply from the lodge: {b.review.ownerReply}</Notice> : null}
                  </Card>
                </Section>
              ) : null}
              {hasInvoice(b) ? <Button kind="secondary" icon="file-document-outline" title="Download the invoice" busy={invoice.busy} onPress={() => invoice.run(b.bookingNo)} /> : null}
              {canCancel(b) ? null : <Button kind="secondary" icon="calendar-refresh-outline" title="Book this lodge again" onPress={() => router.push({ pathname: '/lodge/[id]', params: { id: b.lodgeId } })} />}
              <Button kind="secondary" icon="message-text-outline" title="Get help with this booking" onPress={() => router.push({ pathname: '/support', params: { bookingId: b.id } })} />
              {canCancel(b) ? <Button kind="danger" title="Cancel booking" onPress={() => setSheet('cancel')} /> : null}
            </>
          );
        }}
      </Loaded>

      <Sheet open={sheet === 'cancel'} title="Cancel this booking?" onClose={close}>
        {preview.isPending ? <Loading /> : preview.data ? (
          query.data?.amountPaidOnlinePaise ? <Card><T v="label" c={color.slate}>You get back</T><T v="hero">{money(preview.data.refundPaise)}</T><T v="small" c={color.slate}>{preview.data.rule}</T></Card>
            : <Notice tone="info" icon="information-outline">You have not paid anything online, so there is nothing to pay or refund.</Notice>
        ) : <Notice tone="bad">{preview.error?.message ?? 'Could not work out the refund.'}</Notice>}
        <View style={{ gap: space.s }}><T v="label" c={color.slate}>Reason</T><Row wrap>{REASONS.map((r) => <Chip key={r} label={r} on={r === reason} onPress={() => setReason(r)} />)}</Row></View>
        {cancel.error ? <Notice tone="bad">{cancel.error}</Notice> : null}
        <Row><Button grow kind="secondary" title="Keep it" onPress={close} /><Button grow kind="danger" title="Cancel booking" busy={cancel.busy} disabled={!preview.data} onPress={() => cancel.run()} /></Row>
      </Sheet>
      <Sheet open={sheet === 'review'} title={mine ? 'Edit your review' : 'Rate your stay'} onClose={close}>
        <Stars value={stars} size={40} onChange={setStars} />
        <Field label="What should other guests know? (optional)" value={comment} onChange={setComment} multiline maxLength={2000} />
        {review.error ? <Notice tone="bad">{review.error}</Notice> : null}
        <Button title={mine ? 'Save changes' : 'Send review'} busy={review.busy} onPress={() => review.run()} />
      </Sheet>
    </Page>
  );
}
