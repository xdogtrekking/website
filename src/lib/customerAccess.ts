export const SIGN_OUT_REASON_KEY = "xdog-website-sign-out";

export type SignOutReason = "blacklisted" | "removed";

/**
 * Live customer-doc watch. A missing document does not sign anyone out
 * until this session has already seen that customer's document.
 * `enabled: false` blacklists them and signs them out immediately.
 * A missing `enabled` field stays signed in.
 */
export function sessionEndReason(
  hadCustomer: boolean,
  empty: boolean,
  blacklisted: boolean,
): SignOutReason | null {
  if (!empty && blacklisted) return "blacklisted";
  if (empty && hadCustomer) return "removed";
  return null;
}

/**
 * A save the server has not accepted yet is echoed locally, then removed if
 * the write is denied. That echo is not a deleted account.
 * Only a server snapshot counts as having seen the customer.
 */
export function watchSignOutReason(
  hasPendingWrites: boolean,
  hadCustomer: boolean,
  empty: boolean,
  blacklisted: boolean,
): SignOutReason | null {
  if (hasPendingWrites) return null;
  return sessionEndReason(hadCustomer, empty, blacklisted);
}

export function sawCustomerOnServer(hasPendingWrites: boolean, empty: boolean): boolean {
  return !hasPendingWrites && !empty;
}

export function signOutMessage(reason: string): string {
  if (reason === "blacklisted") return "This account cannot be used. Contact the shop.";
  if (reason === "removed") return "This account is no longer available.";
  return "";
}
