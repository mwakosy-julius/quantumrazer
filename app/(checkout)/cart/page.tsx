import { CartPageClient } from "@/components/cart/CartPageClient";
import { getCartItemsDetailed, mapCartRowsToLines } from "@/lib/data/cart";

export default async function CartPage() {
  const items = await getCartItemsDetailed();
  const lines = mapCartRowsToLines(items);
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);

  return (
    <div className="mx-auto max-w-content px-[var(--content-padding)] py-12">
      <h1 className="text-3xl font-black">Your Cart</h1>
      <CartPageClient initialLines={lines} subtotal={subtotal} />
    </div>
  );
}
