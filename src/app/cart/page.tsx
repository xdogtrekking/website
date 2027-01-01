import { AccountPage } from "@/components/account/AccountTabs";
import { CartBoard } from "@/cart/CartBoard";

export const metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <AccountPage current="cart" title="Cart">
      <CartBoard />
    </AccountPage>
  );
}
