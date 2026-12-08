"use server";

import { OrderStatus, Prisma } from "@prisma/client";
import { cookies, headers } from "next/headers";

import { auth } from "@/lib/auth";
import { DELIVERY_FEE } from "@/lib/currency";
import { fixImageUrl } from "@/lib/images";
import { prisma } from "@/lib/prisma";
import { actionClient } from "@/lib/safe-action";
import { getSnippe, SNIPPE_PROFILE_ID, SNIPPE_REF_PREFIX, toTzPhone } from "@/lib/snippe";
import { SnippeCheckoutSchema } from "@/lib/validations";

const CART_COOKIE = "cart_session";

function siteUrl(): string {
  const h = headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) {
    const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}

function absoluteUrl(base: string, url: string | null): string | undefined {
  if (!url) return undefined;
  return url.startsWith("/") ? `${base}${url}` : url;
}

/**
 * Create a pending order from the customer's bag and open a Snippe checkout
 * for it. The order is confirmed only when Snippe reports the payment as completed.
 */
export const startSnippeCheckoutAction = actionClient(SnippeCheckoutSchema, async (input) => {
  const snippe = getSnippe();
  if (!snippe) {
    throw new Error("Online payment isn't available right now. Please order on WhatsApp: 0687 408 191.");
  }

  const session = await auth();
  const userId = session?.user?.id;
  const cartSessionId = userId ? undefined : cookies().get(CART_COOKIE)?.value;
  if (!userId && !cartSessionId) throw new Error("Your cart is empty.");

  const cartItems = await prisma.cartItem.findMany({
    where: userId ? { userId } : { sessionId: cartSessionId },
    include: { variant: { include: { product: { include: { images: { orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }], take: 1 } } } } } },
  });
  if (cartItems.length === 0) throw new Error("Your cart is empty.");
  for (const item of cartItems) {
    if (!item.variant.product.isActive) {
      throw new Error(`${item.variant.product.name} is no longer available. Please remove it from your cart.`);
    }
    if (item.variant.inventoryCount < item.quantity) {
      throw new Error(`${item.variant.product.name} is out of stock.`);
    }
  }

  const subtotal = cartItems.reduce((sum, item) => sum + Number(item.variant.price) * item.quantity, 0);
  const shippingCost = DELIVERY_FEE;
  const total = Math.round(subtotal + shippingCost);

  const [firstName, ...rest] = input.fullName.split(/\s+/);
  const phone = toTzPhone(input.phone);
  const email = input.email || session?.user?.email || undefined;
  const address = {
    firstName,
    lastName: rest.join(" ") || "-",
    email,
    phone,
    addressLine1: input.address,
    city: input.city,
    state: input.city,
    postalCode: "-",
    country: "TZ",
    shippingMethod: "standard",
  };

  const orderNumber = `QR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const order = await prisma.order.create({
    data: {
      orderNumber,
      userId: userId ?? undefined,
      guestEmail: userId ? undefined : email,
      status: OrderStatus.PENDING,
      subtotal: new Prisma.Decimal(subtotal),
      shippingCost: new Prisma.Decimal(shippingCost),
      tax: new Prisma.Decimal(0),
      total: new Prisma.Decimal(total),
      shippingAddress: address,
      billingAddress: address,
      notes: JSON.stringify({ cartSessionId }),
      items: {
        create: cartItems.map((item) => ({
          variantId: item.variantId,
          productName: item.variant.product.name,
          variantSku: item.variant.sku,
          colorName: item.variant.colorName,
          size: item.variant.size,
          quantity: item.quantity,
          unitPrice: item.variant.price,
          totalPrice: new Prisma.Decimal(Number(item.variant.price) * item.quantity),
        })),
      },
    },
  });

  const base = siteUrl();
  try {
    const checkout = await snippe.checkout.create(
      {
        amount: total,
        currency: "TZS",
        profileId: SNIPPE_PROFILE_ID,
        allowedMethods: ["mobile_money", "card"],
        customer: { name: input.fullName, phone, email },
        description: `Quantum Razer order ${orderNumber}`,
        redirectUrl: `${base}/order-confirmed?order=${encodeURIComponent(orderNumber)}`,
        webhookUrl: `${base}/api/snippe/webhook`,
        metadata: { order_number: orderNumber },
        expiresIn: 3600,
        lineItems: [
          ...cartItems.map((item) => ({
            id: item.variantId,
            name: item.variant.product.name,
            quantity: item.quantity,
            unitPrice: Math.round(Number(item.variant.price)),
            imageUrl: absoluteUrl(base, fixImageUrl(item.variant.product.images[0]?.url)),
            sku: item.variant.sku,
          })),
          ...(shippingCost > 0 ? [{ name: "Delivery", quantity: 1, unitPrice: shippingCost }] : []),
        ],
      },
      { idempotencyKey: orderNumber },
    );

    await prisma.order.update({
      where: { id: order.id },
      data: { stripePaymentIntentId: `${SNIPPE_REF_PREFIX}${checkout.reference}` },
    });

    return { checkoutUrl: checkout.checkoutUrl, orderNumber };
  } catch (err) {
    await prisma.order.update({ where: { id: order.id }, data: { status: OrderStatus.CANCELLED } });
    console.error("Snippe checkout failed", err);
    throw new Error("We couldn't open the payment page. Please try again, or order on WhatsApp: 0687 408 191.");
  }
});
