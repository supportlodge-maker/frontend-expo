/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bookingSteps, calendarLink, ownerTab } from '../src/core/booking';
import { addDays, addMonths, clock12, daysBetween, daysInMonth, money, moneyCompact, parseRupees, plural, weekday, words } from '../src/core/format';
import { htmlBlocks, htmlToText, textToHtml } from '../src/core/html';
import { bankProblem, fillNights, inviteToken, isRazorpayKey, leftoverBlocks, pickNight, raised, submitChecks, updateKind } from '../src/core/rules';

test('money uses Indian grouping and shows paise only when needed', () => {
  assert.equal(money(12345600), '₹1,23,456');
  assert.equal(money(149950), '₹1,499.50');
  assert.equal(money(-5000), '−₹50');
  assert.equal(money(null), '₹0');
  assert.equal(moneyCompact(24_000_000), '₹2.4 L');
});

test('typed amounts become exact paise', () => {
  assert.equal(parseRupees('1,499.5'), 149950);
  assert.equal(parseRupees('0.29'), 29);
  for (const bad of ['', '0', '-5', '1.234', 'abc']) assert.equal(parseRupees(bad), null);
});

test('dates cross months, years and leap days', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(daysBetween('2026-12-29', '2027-01-02'), 4);
  assert.equal(addMonths('2027-01-31', 1), '2027-02-01');
  assert.equal(daysInMonth('2027-02-10'), 28);
  assert.equal(weekday('2026-12-29'), 2);
  assert.equal(clock12('00:30'), '12:30 AM');
  assert.equal(clock12('12:00'), '12 PM');
});

test('words and plurals', () => {
  assert.equal(plural(1, 'city'), '1 city');
  assert.equal(plural(2, 'city'), '2 cities');
  assert.equal(plural(0, 'day'), '0 days');
  assert.equal(words('PENDING_APPROVAL'), 'Pending approval');
});

test('nights the server leaves out count as empty', () => {
  const rows = fillNights([{ date: '2026-12-30', roomsTotal: 10, roomsBooked: 5 }], '2026-12-29', '2026-12-31', 10);
  assert.deepEqual(rows.map((r) => r.occupancyPct), [0, 50, 0]);
});

test('unblocking part of a block keeps the rest', () => {
  assert.deepEqual(leftoverBlocks({ from: '2027-01-01', toExclusive: '2027-01-10' }, { from: '2027-01-03', toExclusive: '2027-01-05' }, '2026-12-29'),
    [{ from: '2027-01-01', toExclusive: '2027-01-03' }, { from: '2027-01-05', toExclusive: '2027-01-10' }]);
  assert.deepEqual(leftoverBlocks({ from: '2026-12-01', toExclusive: '2026-12-31' }, { from: '2026-12-29', toExclusive: '2026-12-31' }, '2026-12-29'), []);
});

test('payment is offered only with a real Razorpay key', () => {
  assert.equal(isRazorpayKey('rzp_test_fake'), false);
  assert.equal(isRazorpayKey('rzp_live_AbCdEf123456'), true);
});

test('update notices', () => {
  const c = { minAppVersion: '1.0.0', latestAppVersion: '2.1.0', forceUpdate: false, appUpdateUrl: 'https://x' };
  assert.equal(updateKind('2.0.0', c), 'optional');
  assert.equal(updateKind('2.0.0', { ...c, forceUpdate: true }), 'required');
  assert.equal(updateKind('2.10.0', c), 'none');
  assert.equal(updateKind('0.9.0', c), 'required');
});

test('bank, invitation and lodge checks', () => {
  assert.equal(bankProblem({ holder: 'Asha', accountNo: '', ifsc: '', upi: 'asha@upi' }), null);
  assert.match(bankProblem({ holder: 'Asha', accountNo: '123456789', ifsc: 'BAD', upi: '' }) ?? '', /IFSC/);
  assert.equal(inviteToken(' https://kailash.example/invite/abc123?x=1 '), 'abc123');
  assert.equal(inviteToken('abc123'), 'abc123');
  assert.equal(raised(100_000, 12.5), 112_500);
  assert.deepEqual(submitChecks({ photos: 3, locationStatus: 'VERIFIED', address: 'A', roomTypes: 0 }).map((c) => c.ok), [true, true, true, false]);
});

test('booking steps and owner tabs', () => {
  const base = { needsAcceptance: false, paymentOption: 'PAY_NOW' as const, refundPaise: 0 };
  assert.deepEqual(bookingSteps({ ...base, status: 'CONFIRMED' }).map((s) => s.state), ['done', 'done', 'next', 'next']);
  assert.deepEqual(bookingSteps({ ...base, status: 'CANCELLED', refundPaise: 5 }).map((s) => s.label), ['Booked', 'Cancelled', 'Refund started']);
  assert.equal(ownerTab({ status: 'CHECKED_IN', checkIn: '2026-12-27', checkOut: '2026-12-29' }, '2026-12-29'), 'today');
  assert.equal(ownerTab({ status: 'CONFIRMED', checkIn: '2027-01-02', checkOut: '2027-01-03' }, '2026-12-29'), 'upcoming');
  assert.match(calendarLink({ lodgeName: 'A & B', bookingNo: 'K1', checkIn: '2027-01-02', checkOut: '2027-01-03', roomTypeName: 'AC' }), /A%20%26%20B&dates=20270102\/20270103/);
});

test('website pages: nothing runs, and the editor keeps headings, paragraphs and lists', () => {
  assert.deepEqual(htmlBlocks('<script>alert(1)</script><h2>Terms</h2><p>Bring&nbsp;ID &amp; pay</p>'), [{ heading: true, text: 'Terms' }, { heading: false, text: 'Bring ID & pay' }]);
  const text = '# Your stay\n\nCarry a photo ID.\n\n• Noon check-in\n\n• 11 AM check-out';
  assert.equal(htmlToText(textToHtml(text)), text);
  assert.equal(textToHtml('a <b> & c'), '<p>a &lt;b&gt; &amp; c</p>');
  assert.equal(textToHtml('one\ntwo'), '<p>one two</p>');
});

test('nights in the price calendar stretch, shrink and clear', () => {
  const one = pickNight(null, '2027-01-01');
  assert.deepEqual(one, { from: '2027-01-01', to: '2027-01-01' });
  const two = pickNight(one, '2027-01-02');
  assert.deepEqual(two, { from: '2027-01-01', to: '2027-01-02' });
  const more = pickNight(two, '2027-02-10');
  assert.deepEqual(more, { from: '2027-01-01', to: '2027-02-10' });
  assert.deepEqual(pickNight(more, '2026-12-30'), { from: '2026-12-30', to: '2027-02-10' });
  assert.deepEqual(pickNight(more, '2027-01-05'), { from: '2027-01-01', to: '2027-01-05' });
  assert.equal(pickNight(one, '2027-01-01'), null);
});

test('a guest still in the house after the check-out day stays under Today', () => {
  assert.equal(ownerTab({ status: 'CHECKED_IN', checkIn: '2026-12-26', checkOut: '2026-12-28' }, '2026-12-30'), 'today');
  assert.equal(ownerTab({ status: 'COMPLETED', checkIn: '2026-12-26', checkOut: '2026-12-28' }, '2026-12-30'), 'past');
});
