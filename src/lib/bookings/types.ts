export type BookingType = "online" | "offline";
export type BookingSource = "cart" | "bookings" | "payment gateway";
export type BookingStatus =
  | "pending"
  | "ready"
  | "failed"
  | "confirmed"
  | "delivered"
  | "returned"
  | "cancelled"
  | "refunded";

export const BOOKING_TYPES: BookingType[] = ["online", "offline"];

export const BOOKING_STATUSES: BookingStatus[] = [
  "pending",
  "ready",
  "failed",
  "confirmed",
  "delivered",
  "returned",
  "cancelled",
  "refunded",
];

/** Snapshot of that product or combo’s catalogue dayPrices at pending write. */
export type BookingDayPrice = {
  days: number;
  price: number;
  discountedPrice?: number;
};

export type BookingItem = {
  productId?: string;
  comboId?: string;
  qty: number;
  size?: string;
  securityDeposit?: number;
  dayPrices?: BookingDayPrice[];
};

export type BookingTotalPrices = {
  amount: number;
  delivery: number;
  pickup: number;
  rental: number;
  security: number;
};

export type BookingDoc = {
  id: string;
  type: BookingType;
  source: BookingSource;
  customerId: string;
  items: BookingItem[];
  deliveryDate: string;
  pickupDate: string;
  days: number;
  totalPrices: BookingTotalPrices;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
};
