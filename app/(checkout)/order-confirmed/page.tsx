import Link from "next/link";

import { RefreshWhilePending } from "@/components/checkout/RefreshWhilePending";
import { Button } from "@/components/ui/Button";
import { whatsappLink } from "@/lib/constants";
import { formatMoney } from "@/lib/currency";
import { syncOrderWithSnippe } from "@/lib/orders/payment";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Props = { searchParams: Record<string, string | string[] | undefined> };

export default async function OrderConfirmedPage({ searchParams }: Props) {
  const raw = searchParams.order;
  const orderNumber = Array.isArray(raw) ? raw[0] : raw;
  const order = orderNumber
    ? await prisma.order.findUnique({ where: { orderNumber }, select: { orderNumber: true, total: true } })
    : null;

  if (!order) {
    return (
      <Shell title="Order not found">
        <p className="mt-4 text-grey-500">We couldn&apos;t find that order. If you&apos;ve paid, please message us on WhatsApp.</p>
        <Actions />
      </Shell>
    );
  }

  const { state, checkoutUrl } = await syncOrderWithSnippe(order.orderNumber);
  const total = formatMoney(Number(order.total));
  const help = whatsappLink(`Hello Quantum Razer, I need help with order ${order.orderNumber}.`);

  if (state === "paid") {
    return (
      <Shell title="Thank you!">
        <p className="mt-4 text-grey-500">
          Your payment of {total} was received and your order is confirmed. We&apos;ll contact you about delivery.
        </p>
        <OrderNo n={order.orderNumber} />
        <Actions help={help} />
      </Shell>
    );
  }

  if (state === "failed") {
    return (
      <Shell title="Payment not completed">
        <p className="mt-4 text-grey-500">
          This payment was cancelled or the payment link expired, so you have not been charged. Your cart is still saved.
        </p>
        <OrderNo n={order.orderNumber} />
        <div className="mt-10 flex flex-col items-center gap-3">
          <Link href="/checkout">
            <Button>Try again</Button>
          </Link>
          <a href={help} target="_blank" rel="noopener noreferrer" className="text-[14px] underline">
            Need help? Message us on WhatsApp
          </a>
        </div>
      </Shell>
    );
  }

  return (
    <Shell title="Waiting for your payment">
      <RefreshWhilePending />
      <p className="mt-4 text-grey-500">
        Approve the {total} payment on your phone. This page updates by itself once your payment is confirmed.
      </p>
      <OrderNo n={order.orderNumber} />
      <div className="mt-10 flex flex-col items-center gap-3">
        {checkoutUrl && (
          <a href={checkoutUrl}>
            <Button>Open payment page</Button>
          </a>
        )}
        <a href={help} target="_blank" rel="noopener noreferrer" className="text-[14px] underline">
          Paid but still waiting? Message us on WhatsApp
        </a>
      </div>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[520px] px-[var(--content-padding)] py-20 text-center">
      <h1 className="text-3xl font-black">{title}</h1>
      {children}
    </div>
  );
}

function OrderNo({ n }: { n: string }) {
  return (
    <p className="mt-2 text-[15px] font-medium text-black">
      Order <span className="font-mono">{n}</span>
    </p>
  );
}

function Actions({ help }: { help?: string }) {
  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <Link href="/products">
        <Button>Continue Shopping</Button>
      </Link>
      {help && (
        <a href={help} target="_blank" rel="noopener noreferrer" className="text-[14px] underline">
          Questions? Message us on WhatsApp
        </a>
      )}
    </div>
  );
}
