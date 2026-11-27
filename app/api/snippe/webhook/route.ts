import { SnippeWebhookVerificationError, verifyWebhook } from "@snippe/sdk";

import { paymentMethodLabel } from "@/lib/email/receipt";
import { confirmPaidOrder } from "@/lib/orders/payment";
import { prisma } from "@/lib/prisma";
import { getSnippe, SNIPPE_REF_PREFIX, snippeWebhookSecret } from "@/lib/snippe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Find which order a Snippe payment belongs to. */
async function findOrderNumber(data: {
  reference: string;
  external_reference?: string;
  metadata?: Record<string, unknown>;
}): Promise<string | null> {
  const fromMeta = data.metadata?.order_number;
  if (typeof fromMeta === "string" && fromMeta) return fromMeta;

  const refs = [data.reference, data.external_reference].filter(Boolean) as string[];
  const direct = await prisma.order.findFirst({
    where: { stripePaymentIntentId: { in: refs.map((r) => `${SNIPPE_REF_PREFIX}${r}`) } },
    select: { orderNumber: true },
  });
  if (direct) return direct.orderNumber;

  // The payment reference can differ from the checkout session reference: look the session up.
  const snippe = getSnippe();
  if (!snippe) return null;
  try {
    const { sessions } = await snippe.checkout.list({ limit: 50 });
    const match = sessions.find((s) => refs.includes(s.reference) || (s.paymentIntentId && refs.includes(s.paymentIntentId)));
    if (!match) return null;
    const meta = match.metadata?.order_number;
    if (typeof meta === "string" && meta) return meta;
    const bySession = await prisma.order.findFirst({
      where: { stripePaymentIntentId: `${SNIPPE_REF_PREFIX}${match.reference}` },
      select: { orderNumber: true },
    });
    return bySession?.orderNumber ?? null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const signingKey = snippeWebhookSecret();
  if (!signingKey) return new Response("Snippe webhook not configured", { status: 503 });

  const rawBody = await req.text();
  let event;
  try {
    event = verifyWebhook({
      rawBody,
      signature: req.headers.get("x-webhook-signature"),
      timestamp: req.headers.get("x-webhook-timestamp"),
      signingKey,
    });
  } catch (err) {
    if (err instanceof SnippeWebhookVerificationError) return new Response("Invalid signature", { status: 400 });
    return new Response("Bad request", { status: 400 });
  }

  if (!event.type.startsWith("payment.")) return new Response("OK", { status: 200 });

  const data = event.data as { reference: string; external_reference?: string; metadata?: Record<string, unknown> };
  const orderNumber = await findOrderNumber(data);
  if (!orderNumber) {
    console.warn("Snippe webhook: no order found", event.id, data.reference);
    return new Response("OK", { status: 200 });
  }

  // A failed attempt doesn't end the order: the customer can retry on the same Snippe page.
  // Orders that are never paid are cancelled when their checkout session expires.
  if (event.type === "payment.completed") {
    const channel = (event.data as { channel?: { type?: string; provider?: string } }).channel;
    await confirmPaidOrder(orderNumber, paymentMethodLabel(channel));
  }
  return new Response("OK", { status: 200 });
}
