import { Resend } from "resend";

import { PaymentReceipt, type ReceiptProps } from "@/emails/PaymentReceipt";
import { SellerOrderAlert } from "@/emails/SellerOrderAlert";
import { prisma } from "@/lib/prisma";
import { snippeRefFromOrder } from "@/lib/snippe";

const PROVIDERS: Record<string, string> = {
  mpesa: "M-Pesa",
  "m-pesa": "M-Pesa",
  vodacom: "M-Pesa",
  airtel: "Airtel Money",
  tigo: "Mixx by Yas",
  mixx: "Mixx by Yas",
  yas: "Mixx by Yas",
  halotel: "HaloPesa",
  halopesa: "HaloPesa",
};

/** "Mobile money (M-Pesa) via Snippe" style label from Snippe's channel info. */
export function paymentMethodLabel(
  channel?: { type?: string; provider?: string } | null,
): string {
  const provider = channel?.provider
    ? (PROVIDERS[channel.provider.toLowerCase()] ?? channel.provider)
    : null;
  if (channel?.type === "card") return "Card via Snippe";
  if (
    channel?.type === "mobile_money" ||
    channel?.type === "mobile" ||
    provider
  ) {
    return provider ? `${provider} via Snippe` : "Mobile money via Snippe";
  }
  return "Snippe";
}

type Address = {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  addressLine1?: string;
  city?: string;
};

/** Data for the receipt template, from a paid order. */
export async function buildReceipt(
  orderId: string,
  paymentMethod = "Snippe",
): Promise<{ to: string | null; props: ReceiptProps } | null> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, user: true },
  });
  if (!order) return null;
  const a = (order.shippingAddress ?? {}) as Address;
  const name =
    [a.firstName, a.lastName && a.lastName !== "-" ? a.lastName : ""]
      .filter(Boolean)
      .join(" ") ||
    [order.user?.firstName, order.user?.lastName].filter(Boolean).join(" ") ||
    "Customer";
  return {
    to: order.user?.email ?? order.guestEmail ?? a.email ?? null,
    props: {
      orderNumber: order.orderNumber,
      paidAt: order.updatedAt,
      customerName: name,
      phone: a.phone,
      address: a.addressLine1,
      city: a.city,
      items: order.items.map((i) => ({
        name: i.productName,
        option:
          [i.colorName, i.size]
            .filter((s) => s && !["One Size", "OS", "Universal"].includes(s))
            .join(" · ") || null,
        quantity: i.quantity,
        unitPrice: Number(i.unitPrice),
        total: Number(i.totalPrice),
      })),
      subtotal: Number(order.subtotal),
      delivery: Number(order.shippingCost),
      total: Number(order.total),
      paymentMethod,
      paymentReference: snippeRefFromOrder(order.stripePaymentIntentId),
      siteUrl:
        process.env.NEXT_PUBLIC_SITE_URL || "https://www.quantumrazer.com",
    },
  };
}

/**
 * Email the customer their receipt. Needs RESEND_API_KEY, and a sending address on
 * a domain verified in Resend (RESEND_FROM, default receipts@quantumrazer.com).
 * Never throws: a failed email must not undo a confirmed payment.
 */
export async function sendPaymentReceipt(
  orderId: string,
  paymentMethod?: string,
): Promise<{ sent: boolean; reason?: string }> {
  try {
    const key = process.env.RESEND_API_KEY?.trim();
    if (!key) return { sent: false, reason: "RESEND_API_KEY not set" };
    const receipt = await buildReceipt(orderId, paymentMethod);
    if (!receipt) return { sent: false, reason: "order not found" };
    if (!receipt.to) return { sent: false, reason: "customer gave no email" };

    const { error } = await new Resend(key).emails.send({
      from:
        process.env.RESEND_FROM?.trim() ||
        "Quantum Razer <receipts@quantumrazer.com>",
      to: receipt.to,
      replyTo: process.env.RESEND_REPLY_TO?.trim() || undefined,
      subject: `Your Quantum Razer receipt — ${receipt.props.orderNumber}`,
      react: PaymentReceipt(receipt.props),
    });
    if (error) {
      console.error("Receipt email failed", error);
      return { sent: false, reason: error.message };
    }
    return { sent: true };
  } catch (err) {
    console.error("Receipt email failed", err);
    return { sent: false, reason: "error" };
  }
}

/**
 * Tell the shop about a paid order that needs delivering. Recipients come from
 * SELLER_NOTIFY_EMAIL (one address, or several separated by commas).
 * Never throws.
 */
export async function sendSellerOrderAlert(
  orderId: string,
  paymentMethod?: string,
): Promise<{ sent: boolean; reason?: string }> {
  try {
    const key = process.env.RESEND_API_KEY?.trim();
    const to = (process.env.SELLER_NOTIFY_EMAIL ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!key) return { sent: false, reason: "RESEND_API_KEY not set" };
    if (to.length === 0)
      return { sent: false, reason: "SELLER_NOTIFY_EMAIL not set" };
    const receipt = await buildReceipt(orderId, paymentMethod);
    if (!receipt) return { sent: false, reason: "order not found" };
    const r = receipt.props;
    const site = (r.siteUrl ?? "https://www.quantumrazer.com").replace(
      /\/+$/,
      "",
    );

    const { error } = await new Resend(key).emails.send({
      from:
        process.env.RESEND_FROM?.trim() ||
        "Quantum Razer <receipts@quantumrazer.com>",
      to,
      subject: `💰 Paid ${r.orderNumber}: TSh ${Math.round(r.total).toLocaleString("en-US")} — deliver to ${r.customerName}`,
      react: SellerOrderAlert({
        orderNumber: r.orderNumber,
        paidAt: r.paidAt,
        total: r.total,
        paymentMethod: r.paymentMethod,
        customerName: r.customerName,
        phone: r.phone,
        email: receipt.to,
        address: r.address,
        city: r.city,
        items: r.items.map((i) => ({
          name: i.name,
          option: i.option,
          quantity: i.quantity,
        })),
        adminUrl: `${site}/admin/orders/${encodeURIComponent(r.orderNumber)}`,
      }),
    });
    if (error) {
      console.error("Seller alert failed", error);
      return { sent: false, reason: error.message };
    }
    return { sent: true };
  } catch (err) {
    console.error("Seller alert failed", err);
    return { sent: false, reason: "error" };
  }
}
