"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ProfileCompletion } from "@/lib/profileCompletion";

export type AccountStatus = {
  signedIn: boolean;
  ready: boolean;
  completion: ProfileCompletion | null;
  photo: string | null;
};

const empty: AccountStatus = { signedIn: false, ready: false, completion: null, photo: null };

const AccountStatusContext = createContext<AccountStatus>(empty);

export function AccountStatusProvider({ value, children }: { value: AccountStatus; children: ReactNode }) {
  return <AccountStatusContext.Provider value={value}>{children}</AccountStatusContext.Provider>;
}

export function useAccountStatus(): AccountStatus {
  return useContext(AccountStatusContext);
}
