export type BookingType = "online" | "offline";
export type BookingSource = "cart" | "bookings" | "payment gateway";
export type BookingOffer = "buy" | "rent";
export type BookingHandover = "home_delivery" | "store_pickup";
export type BookingStatus =
  | "requested"
  | "pending"
  | "confirmed"
  | "delivered"
  | "returned"
  | "completed"
  | "cancelled";

export const BOOKING_TYPES: BookingType[] = ["online", "offline"];

export const BOOKING_STATUSES: BookingStatus[] = [
  "requested",
  "pending",
  "confirmed",
  "delivered",
  "returned",
  "completed",
  "cancelled",
];

/** Snapshot of that product or combo’s catalogue dayPrices at inquiry or pending write. */
export type BookingDayPrice = {
  days: number;
  price: number;
  discountedPrice?: number;
};

export type BookingItem = {
  productId?: string;
  comboId?: string;
  qty: number;
  offer: BookingOffer;
  size?: string;
  securityDeposit?: number;
  /** Rent only. When set, this line’s rental is excluded from the security table and this amount is added. */
  securityOverride?: number;
  dayPrices?: BookingDayPrice[];
};

export type RentTotalPrices = {
  amount: number;
  delivery: number;
  pickup: number;
  rental: number;
  security: number;
};

export type BuyTotalPrices = {
  amount: number;
  delivery: number;
  sale: number;
};

export type BookingTotalPrices = RentTotalPrices | BuyTotalPrices;

export type BookingPayment = {
  method: "offline" | "upi" | "credit_card" | "debit_card" | "online";
  amount: number;
  recordedBy: string;
  recordedAt: string;
  externalId?: string;
  auditId?: string;
};

export type BookingRefund = {
  amount: number;
  externalId?: string;
  auditId?: string;
};

type BookingDocBase = {
  id: string;
  type: BookingType;
  source: BookingSource;
  handover?: BookingHandover;
  /** One-way driving km store → customer. Present only for `home_delivery`. */
  km?: number;
  customerId: string;
  items: BookingItem[];
  deliveryDate: string;
  payment?: BookingPayment;
  refund?: BookingRefund;
  invoice?: string;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
};

export type RentBookingDoc = BookingDocBase & {
  offer: "rent";
  pickupDate: string;
  days: number;
  totalPrices: RentTotalPrices;
};

export type BuyBookingDoc = BookingDocBase & {
  offer: "buy";
  totalPrices: BuyTotalPrices;
};

export type BookingDoc = RentBookingDoc | BuyBookingDoc;

export const AUDIT_EVENT_TYPES = [
  "requested",
  "pending",
  "confirmed",
  "delivered",
  "returned",
  "completed",
  "cancelled",
  "others",
] as const;

export type AuditEventType = (typeof AUDIT_EVENT_TYPES)[number];
export type RefundChoice = "none" | "partial" | "full";

export type BookingAuditAsset = {
  type: "photo";
  url: string;
};

export type BookingAudit = {
  id: string;
  eventType: AuditEventType;
  audience: Array<"customer" | "admin">;
  customerId: string;
  at: string;
  customerNotes?: string;
  assets?: BookingAuditAsset[];
  refundType?: RefundChoice;
  refundAmount?: number;
};
