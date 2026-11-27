import { OrderStatus } from "@prisma/client";

import { inngest } from "@/lib/inngest";
import { prisma } from "@/lib/prisma";
import { getSnippe, snippeRefFromOrder } from "@/lib/snippe";

/** What we keep in `order.notes` while an order waits for payment. */
type PendingNotes = { cartSessionId?: string };

export function readPendingNotes(notes: string | null): PendingNotes {
  if (!notes) return {};
  try {
    const parsed = JSON.parse(notes) as PendingNotes;
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Mark a pending order as paid: take the items out of stock, empty the
 * customer's bag of those items and send the confirmation email.
 * Only call this once Snippe reports the payment as completed.
 * Safe to call more than once (webhook and return page may both call it).
 */
export async function confirmPaidOrder(orderNumber: string): Promise<boolean> {
  const order = await prisma.order.findUnique({ where: { orderNumber }, include: { items: true } });
  if (!order) return false;
  // Money received wins: an order we cancelled for an expired/failed checkout is revived.
  const open: OrderStatus[] = [OrderStatus.PENDING, OrderStatus.CANCELLED];
  if (!open.includes(order.status)) return true;

  const confirmed = await prisma.$transaction(async (tx) => {
    const res = await tx.order.updateMany({
      where: { id: order.id, status: { in: open } },
      data: { status: OrderStatus.CONFIRMED },
    });
    if (res.count === 0) return false;

    for (const item of order.items) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { inventoryCount: { decrement: item.quantity } },
      });
    }

    const { cartSessionId } = readPendingNotes(order.notes);
    const owner = order.userId ? { userId: order.userId } : cartSessionId ? { sessionId: cartSessionId } : null;
    if (owner) {
      await tx.cartItem.deleteMany({ where: { ...owner, variantId: { in: order.items.map((i) => i.variantId) } } });
    }
    return true;
  });

  if (confirmed) {
    try {
      await inngest.send({ name: "order/created", data: { orderId: order.id, orderNumber: order.orderNumber } });
    } catch (err) {
      // The order is paid and saved; a missing email must not break payment confirmation.
      console.error("order/created event failed", err);
    }
  }
  return confirmed;
}

/** Cancel an order that is still waiting for payment (payment failed, cancelled or expired). */
export async function cancelPendingOrder(orderNumber: string): Promise<void> {
  await prisma.order.updateMany({
    where: { orderNumber, status: OrderStatus.PENDING },
    data: { status: OrderStatus.CANCELLED },
  });
}

export type PaymentState = "paid" | "pending" | "failed" | "unknown";

/**
 * Ask Snippe for the latest state of an order's checkout session and update the
 * order to match. Used when the customer returns from the payment page.
 */
export async function syncOrderWithSnippe(orderNumber: string): Promise<{ state: PaymentState; checkoutUrl?: string }> {
  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order) return { state: "unknown" };
  if (order.status === OrderStatus.REFUNDED) return { state: "failed" };
  if (order.status !== OrderStatus.PENDING && order.status !== OrderStatus.CANCELLED) return { state: "paid" };

  const ref = snippeRefFromOrder(order.stripePaymentIntentId);
  const snippe = getSnippe();
  const fallback: PaymentState = order.status === OrderStatus.CANCELLED ? "failed" : "pending";
  if (!ref || !snippe) return { state: fallback };

  try {
    const session = await snippe.checkout.get(ref);
    if (session.status === "completed") {
      await confirmPaidOrder(orderNumber);
      return { state: "paid" };
    }
    if (session.status === "expired" || session.status === "cancelled") {
      await cancelPendingOrder(orderNumber);
      return { state: "failed" };
    }
    if (order.status === OrderStatus.CANCELLED) return { state: "failed" };
    return { state: "pending", checkoutUrl: session.checkoutUrl };
  } catch {
    return { state: fallback };
  }
}
