import type { Quote } from '../../api/types';
import { dayLabel, money, plural } from '../../core/format';
import { Divider, InfoRow, Pill } from '../../ui/kit';
import { color } from '../../ui/theme';

/** What the total is made of, night by night when the nights differ in price. */
export function PriceTable({ quote: q, atHotel }: { quote: Quote; atHotel?: boolean }) {
  const differ = new Set(q.nightlyRates.map((n) => n.ratePaise)).size > 1;
  const saved = q.lodgeOfferPaise + q.couponDiscountPaise;
  return (
    <>
      {differ
        ? q.nightlyRates.map((n) => <InfoRow key={n.date} label={`${dayLabel(n.date)}${q.rooms > 1 ? ` × ${q.rooms}` : ''}`} value={money(n.ratePaise * q.rooms)} />)
        : <InfoRow label={`${plural(q.rooms, 'room')} × ${plural(q.nights, 'night')}`} value={money(q.subtotalPaise)} />}
      {q.lodgeOfferPaise > 0 ? <InfoRow label={`Lodge offer (${q.lodgeOfferPct}%)`} value={`−${money(q.lodgeOfferPaise)}`} tint={color.green} /> : null}
      {q.couponDiscountPaise > 0 ? <InfoRow label={`Coupon ${q.couponCode}`} value={`−${money(q.couponDiscountPaise)}`} tint={color.green} /> : null}
      <InfoRow label={`GST (${q.gstRatePct}%)`} value={money(q.gstPaise)} />
      {atHotel ? <InfoRow label={`Pay-at-hotel fee (${q.payAtHotelFeePct}%)`} value={money(q.payAtHotelFeePaise)} /> : null}
      <Divider />
      <InfoRow bold label="Total" value={money(atHotel ? q.payAtHotelTotalPaise : q.totalPaise)} />
      {saved > 0 ? <Pill tone="good" icon="tag-check-outline" label={`You save ${money(saved)}`} /> : null}
    </>
  );
}
