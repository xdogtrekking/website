"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { LatLng } from "@/lib/newCustomerForm";
import type { ProfileCompletion } from "@/lib/profileCompletion";

export type AccountStatus = {
  signedIn: boolean;
  ready: boolean;
  completion: ProfileCompletion | null;
  photo: string | null;
  /** Profile delivery address. Empty until the customer document loads. */
  address: string | null;
  /** Profile map pin. Empty until the customer document loads. */
  location: LatLng | null;
  /** Customer document id when this phone already has a customer. */
  customerId: string | null;
  /** Firebase Auth uid after OTP. */
  authUid: string | null;
};

const empty: AccountStatus = {
  signedIn: false,
  ready: false,
  completion: null,
  photo: null,
  address: null,
  location: null,
  customerId: null,
  authUid: null,
};

const AccountStatusContext = createContext<AccountStatus>(empty);

export function AccountStatusProvider({ value, children }: { value: AccountStatus; children: ReactNode }) {
  return <AccountStatusContext.Provider value={value}>{children}</AccountStatusContext.Provider>;
}

export function useAccountStatus(): AccountStatus {
  return useContext(AccountStatusContext);
}
