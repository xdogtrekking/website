"use client";

import { CartLines } from "@/components/CartLines";
import { AccountTabs } from "./AccountTabs";
import { useAccountStatus } from "./accountStatus";
import frame from "./AccountTabs.module.css";
import listing from "@/app/listing.module.css";

export function CartAccount() {
  const { ready, signedIn } = useAccountStatus();

  if (!ready || !signedIn) {
    return (
      <div className="container">
        <CartLines />
      </div>
    );
  }

  return (
    <div className={`container ${listing.page}`}>
      <div className={frame.frame}>
        <AccountTabs current="cart" requireSignIn={false} />
        <div className={frame.body}>
          <CartLines embedded />
        </div>
      </div>
    </div>
  );
}
