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

export type BookingDoc = {
  id: string;
  type: BookingType;
  source: BookingSource;
  customerId: string;
  items: BookingItem[];
  deliveryDate: string;
  pickupDate: string;
  days: number;
  totalRentalCost: number;
  totalDeliveryCost: number;
  totalPickupCost: number;
  totalSecurityDeposit: number;
  total: number;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
};
