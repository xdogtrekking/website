import type { Metadata } from "next";
import { CartLines } from "@/components/CartLines";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <div className="container">
      <CartLines />
    </div>
  );
}
