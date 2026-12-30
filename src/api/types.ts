export interface Page<T> { items: T[]; total: number; page: number; size: number; hasMore: boolean }

export interface Me {
  kind: 'GUEST' | 'OWNER' | 'ADMIN' | 'STAFF' | string;
  id: number;
  name: string;
  mobile?: string | null;
  email?: string | null;
  emailVerified?: boolean;
  gender?: string;
  photoUrl?: string | null;
  role: string;
  permissions?: string[];
  owner?: { ownerId: number; businessName: string | null; gstNo: string | null; kycStatus: string; bankMasked: string } | null;
}
export interface OtpSent { challengeId: string; channel: string; sentTo: string; expiresIn: number; resendAfter: number }
export interface TokenPair { accessToken: string; refreshToken: string; role: string; isNewUser: boolean }

export interface City { id: number; name: string; state: string; centerLat: number; centerLng: number; serviceRadiusKm: number }
export interface Amenity { code: string; name: string }
export interface Offer { code: string; description: string; validTill?: string | null }
export interface Banner { id: number; bannerId: number; title: string; subtitle: string | null; theme: string; cta: string; cityId: number | null; target?: string | null; sortOrder: number; active: boolean }
export interface AdminOffice { name: string; address: string; landmark: string; phone: string; email: string; hours: string; latitude: number; longitude: number }
export interface AppConfig {
  minAppVersion: string; latestAppVersion: string; forceUpdate: boolean; appUpdateUrl: string; maintenanceMode: boolean;
  supportPhone: string; supportEmail: string; holdMinutes: number; nearMeRadiusKm: number; payAtHotelSurchargePct: number;
  cancellationSlabs: { hoursBefore: number; refundPct: number }[]; adminOffice?: AdminOffice | null;
  /** Set on the backend. Without it there is no Google button. */
  googleClientId?: string | null;
}
export interface LodgeCard {
  id: number; name: string; area: string; cityId: number; latitude: number; longitude: number; rating: number; reviewCount: number;
  offerPct: number; payAtLodge: boolean; coupleFriendly: boolean; instantConfirm: boolean; fromPricePaise: number | null;
  originalPricePaise: number | null; available: boolean; distanceKm: number | null; amenities: string[]; roomsLeft: number;
  coverPhotoUrl?: string | null; photoUrl?: string | null;
}
export interface Home { banners: Banner[]; nearby: LodgeCard[]; topRated: LodgeCard[]; offers: Offer[] }
export interface Photo { id: number; url: string; isCover: boolean }
export interface RoomType {
  id: number; name: string; ac: boolean; maxGuests: number; totalRooms: number; basePricePaise: number; weekendPricePaise: number;
  bedType: string; sizeSqft: number; active: boolean; photos?: { id: number; url: string }[];
}
export interface LodgeDetail {
  id: number; name: string; cityId: number; area: string; address: string; landmark: string; pincode: string; latitude: number; longitude: number;
  rating: number; reviewCount: number; offerPct: number; payAtLodge: boolean; instantConfirm: boolean; coupleFriendly: boolean;
  checkInTime: string; checkOutTime: string; description: string; amenities: string[]; houseRules: string[]; roomTypes: RoomType[];
  directionsUrl?: string | null; photos: Photo[]; landmarks?: { name: string; category: string; distanceM: number }[];
  status?: string; locationStatus?: string; locationAccuracyM?: number; phone?: string; ownerId?: number; commissionPct?: number;
}
export interface Quote {
  nights: number; rooms: number; nightlyRates: { date: string; ratePaise: number; kind: string }[]; subtotalPaise: number;
  lodgeOfferPct: number; lodgeOfferPaise: number; couponCode: string | null; couponDiscountPaise: number; couponError: string | null;
  taxablePaise: number; gstRatePct: number; gstPaise: number; totalPaise: number; payAtHotelFeePct: number; payAtHotelFeePaise: number;
  payAtHotelTotalPaise: number;
}
export interface RoomOption extends RoomType { roomsLeft: number; available: boolean; quote: Quote }
export interface Review { reviewId: number; lodgeId?: number; reviewerName: string; rating: number; comment: string; ownerReply: string | null; createdAt: string | null; isHidden?: boolean; reportedCount?: number }
export interface ReviewPage { rating: number; reviewCount: number; items: Review[]; total: number }
export type PaymentOption = 'PAY_NOW' | 'PAY_AT_HOTEL';
export interface Contact { kind: string; heading: string; name: string; address: string; landmark?: string | null; phone?: string | null; email?: string | null; hours?: string | null; latitude: number; longitude: number; note: string }
export interface Booking {
  id: number; bookingNo: string; status: string; paymentStatus: string; paymentOption: PaymentOption; lodgeId: number; lodgeName: string | null;
  roomTypeId: number; roomTypeName: string; checkIn: string; checkOut: string; nights: number; rooms: number; guests: number;
  guestName: string; guestPhone: string; subtotalPaise: number; discountPaise: number; gstPaise: number; surchargePaise: number;
  totalPaise: number; amountPaidOnlinePaise: number; amountDueAtHotelPaise: number; refundPaise: number; couponCode: string | null;
  source: string; holdExpiresAt: string | null; needsAcceptance: boolean; reviewed: boolean; createdAt: string | null; contact?: Contact | null;
  review?: { reviewId: number; rating: number; comment: string | null; ownerReply: string | null } | null;
}
export interface CancelPreview { refundPct: number; refundPaise: number; hoursBeforeCheckIn: number; rule: string }
export interface PaymentOrder { keyId: string; orderId: string; amountPaise: number; currency: string; bookingId: number; bookingNo: string; name: string; description: string; holdExpiresAt: string | null }
export interface WishlistItem { lodgeId: number; name: string; area: string; rating: number }
export interface SavedGuest { id: number; name: string; age: number | null; gender: string | null }
export interface Notice { id: number; title: string; body: string; type: string; isRead: boolean; createdAt: string | null }
export interface Ticket { ticketId: number; subject: string; category: string; status: string; priority?: string | null; bookingId?: number | null; createdAt?: string | null; raisedById?: number | null }
export interface TicketMessage { messageId?: number; id?: number; senderSide: string; message: string; createdAt?: string | null }

export interface OwnerLodge { id: number; name: string; area: string; status: string; locationStatus: string; rooms: number }
export interface OwnerDashboard { checkinsToday: number; checkoutsToday: number; upcoming: number; awaitingAcceptance: number; revenueMonthPaise: number; occupancyPct: number }
export interface OwnerEarnings {
  from: string; to: string; grossPaise: number; netPaise: number;
  lodges: { lodgeId: number; name: string; bookings: number; grossPaise: number; commissionPct: number; commissionPaise: number; deductionsPaise: number; netPaise: number }[];
}
export interface Payout {
  id: string; periodLabel: string; bookings: number; grossPaise: number; commissionPct: number; deductionPaise: number; netPaise: number;
  status: string; utr: string | null; paidAt: string | null; ownerId: number; ownerName?: string | null; lodgeName?: string | null;
}
export interface Staff { staffId: number; lodgeId: number | null; name: string; mobile: string; permissions: string[]; active: boolean | number }
export interface LodgeOffer { offerId: number; lodgeId: number; title: string; discountPct: number; validFrom: string; validTo: string; active: boolean | number }
export interface CalendarDay { date: string; total: number; booked: number; held: number; blocked: number; free: number; version: number; pricePaise: number | null; customPrice: boolean }
export interface RoomBlock { blockId: number; fromDate: string; toDate: string; rooms: number; reason: string | null }
export interface KycDoc { docId: number; docType: string; status: string; remarks: string | null; url?: string | null; createdAt?: string | null }
export interface KycStatus { kycStatus: string; remarks: string | null; documents: KycDoc[] }
export interface BankAccount { accountHolder: string | null; upiId: string | null; accountMasked: string | null; verified: boolean }
export interface OccupancyRow { lodgeId: number; lodgeName: string; date: string; roomsTotal: number; roomsBooked: number; occupancyPct: number }
export interface Presigned { uploadUrl: string; method: string; headers: Record<string, string>; fileKey: string }
export type RoomTypeInput = Pick<RoomType, 'name' | 'totalRooms' | 'basePricePaise' | 'weekendPricePaise' | 'maxGuests' | 'ac' | 'bedType' | 'sizeSqft'>;
export interface PricingRule { ruleType: 'WEEKEND' | 'FESTIVAL' | 'SEASON'; valuePct?: number; valuePaise?: number; fromDate?: string; toDate?: string; daysOfWeek?: string }

export interface AdminDashboard { from: string; to: string; bookings: number; gmvPaise: number; lodgeRevenuePaise: number; activeLodges: number; activeUsers: number; commissionPaise: number; cancellations: number; cancellationPct: number }
export interface TrendPoint { period: string; value: number; commissionPaise?: number }
export interface CityDemand { cityId: number; cityName: string; bookings: number; liveLodges: number; searches: number }
export interface AdminOwner { userId: number; businessName: string | null; kycStatus: string; bankVerified: boolean; status: string; bankMasked?: string | null; gstNo?: string | null }
export interface AdminLodge extends LodgeDetail { status: string; locationStatus: string; ownerId: number; commissionPct: number; owner?: AdminOwner; ownerMobile?: string | null; submittedAt?: string | null; duplicateSuspect?: boolean; locationReports?: unknown[] }
export interface OwnerRow { ownerId: number; businessName: string | null; status: string; kycStatus: string; kycRemarks: string | null; contactName: string | null; mobile: string | null; email: string | null }
export interface KycDetail { owner: AdminOwner; documents: KycDoc[]; bank: { holderName: string | null; ifsc: string | null; accountLast4: string | null; upiId: string | null; verified: boolean } | null; invite?: OwnerInvite | null }
export interface OwnerInvite { status: 'SENT' | 'USED' | 'CANCELLED' | 'EXPIRED'; sentAt: string | null; expiresAt: string | null; cancelledAt: string | null }
export interface AdminUser { id: number; name: string | null; mobile: string | null; email: string | null; role: string; status: string }
export interface Refund { id: number; bookingId: number; bookingNo: string; amountPaise: number; reason: string; status: string; createdAt: string | null }
export interface Payment { id?: number; paymentId?: number; bookingId: number; bookingNo?: string; amountPaise: number; status: string; method?: string | null; createdAt?: string | null; gatewayOrderId?: string | null }
export interface Coupon { code: string; type: 'PERCENT' | 'FLAT'; value: number; maxDiscountPaise: number; minBookingPaise: number; validTill: string; usageLimit: number; usedCount: number; active: boolean; description: string }
export interface AuditRow { id: number; actor: string; action: string; entity: string; entityId: string | null; detail: string | null; at: string }
export interface LodgeRequest { id: number; reference: string; applicantName: string; mobile: string | null; email: string | null; cityId: number | null; lodgeName: string | null; status: string; createdAt: string | null; decidedAt: string | null; documents?: { id: number; docType: string; sha256: string; createdAt: string | null }[] }
export interface SubAdmin { id: number; email: string; name: string; role: string; permissions: string[]; roles?: string[]; status: string }
export interface AgentApplication { id: number; name: string; mobile: string; email: string | null; cityName: string | null; note: string | null; status: string; decisionReason: string | null; createdAt: string | null }
export interface AdminSettings {
  holdMinutes: number; defaultCommissionPct: number; paymentGatewayFeePct: number; payAtHotelSurchargePct: number; nearMeRadiusKm: number;
  gstThresholdPaise: number; gstRateUpToThresholdPct: number; gstRateAboveThresholdPct: number; festivalDates: string[]; festivalUpliftPct: number;
  tdsDeductionPct: number; payoutCycle: string;
}
export interface GstReport {
  from: string; to: string;
  rows: { date: string; bookingNo: string; lodgeName: string; taxablePaise: number; gstPaise: number; payAtHotelFeePaise: number; totalPaise: number; status: string }[];
  totals: { taxablePaise: number; gstPaise: number; payAtHotelFeePaise: number };
}

export interface SitePage { slug: string; title: string; htmlContent: string }
export interface Device { id: string; device: string | null; signedInAt: string; lastSeenAt: string; expiresAt: string; current: boolean }
export interface LodgeApplication {
  applicantName: string; mobile: string; email: string; cityId: number; lodgeName: string; address: string; latitude: number; longitude: number; accuracyM: number;
  rooms: { name: string; ac: boolean; maxGuests: number; totalRooms: number; basePricePaise: number }[]; consent: { accepted: boolean }; documents: { docType: string; storageKey: string; sha256: string }[];
}

export interface AdminBooking extends Booking {
  forwardedToLodge: boolean;
  history: { fromStatus: string | null; toStatus: string; changedBy: string | null; reason: string | null; changedAt: string }[];
  payments: Payment[]; refunds: { id: number; amountPaise: number; reason: string; status: string; createdAt: string | null }[];
}
export interface LodgeRequestDetail extends LodgeRequest { address?: string | null; latitude?: number | null; longitude?: number | null; infoRequestedNote?: string | null; payload?: { rooms?: LodgeApplication['rooms'] } | null }
