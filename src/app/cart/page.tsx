import type { Metadata } from "next";
import { CartAccount } from "@/components/account/CartAccount";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return <CartAccount />;
}
