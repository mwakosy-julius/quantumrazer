import {
  Body,
  Column,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";

export type ReceiptItem = { name: string; option?: string | null; quantity: number; unitPrice: number; total: number };

export type ReceiptProps = {
  orderNumber: string;
  paidAt: Date;
  customerName: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  items: ReceiptItem[];
  subtotal: number;
  delivery: number;
  total: number;
  paymentMethod: string;
  paymentReference?: string | null;
  siteUrl?: string;
};

const INK = "#111111";
const MUTED = "#6B7280";
const LINE = "#E5E7EB";
const YELLOW = "#FFD400";
const font = '"Helvetica Neue", Helvetica, Arial, sans-serif';

const tsh = (n: number) => `TSh ${Math.round(n).toLocaleString("en-US")}`;

function dateLabel(d: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dar_es_Salaam",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** Receipt emailed to the customer once Snippe confirms their payment. */
export function PaymentReceipt(p: ReceiptProps) {
  const site = p.siteUrl ?? "https://www.quantumrazer.com";
  const first = p.customerName.split(/\s+/)[0] || "there";
  return (
    <Html>
      <Head />
      <Preview>{`Receipt ${p.orderNumber}: ${tsh(p.total)} paid to Quantum Razer`}</Preview>
      <Body style={{ backgroundColor: "#F3F4F6", fontFamily: font, margin: 0, padding: "24px 0" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", backgroundColor: "#FFFFFF", borderRadius: "12px", overflow: "hidden" }}>
          {/* Header */}
          <Section style={{ backgroundColor: INK, padding: "28px 32px" }}>
            <Row>
              <Column>
                <Text style={{ margin: 0, color: "#FFFFFF", fontSize: "22px", fontWeight: 900, letterSpacing: "0.5px" }}>
                  QUANTUM <span style={{ color: YELLOW }}>RAZER</span>
                </Text>
                <Text style={{ margin: "4px 0 0", color: "#9CA3AF", fontSize: "12px" }}>Mwenge, Dar es Salaam</Text>
              </Column>
              <Column align="right">
                <Text style={{ margin: 0, color: "#9CA3AF", fontSize: "11px", letterSpacing: "1.5px" }}>RECEIPT</Text>
                <Text
                  style={{
                    display: "inline-block",
                    margin: "6px 0 0",
                    padding: "4px 12px",
                    borderRadius: "999px",
                    backgroundColor: "#22C55E",
                    color: "#FFFFFF",
                    fontSize: "12px",
                    fontWeight: 700,
                  }}
                >
                  PAID
                </Text>
              </Column>
            </Row>
          </Section>

          {/* Greeting */}
          <Section style={{ padding: "28px 32px 8px" }}>
            <Text style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: INK }}>Thank you, {first}!</Text>
            <Text style={{ margin: "8px 0 0", fontSize: "15px", lineHeight: "22px", color: "#374151" }}>
              We&apos;ve received your payment of <strong>{tsh(p.total)}</strong>. Keep this email as your proof of purchase
              and for warranty.
            </Text>
          </Section>

          {/* Receipt details */}
          <Section style={{ padding: "16px 32px 0" }}>
            {[
              ["Receipt no.", p.orderNumber],
              ["Date", dateLabel(p.paidAt)],
              ["Payment method", p.paymentMethod],
              ...(p.paymentReference ? [["Payment reference", p.paymentReference]] : []),
            ].map(([k, v]) => (
              <Row key={k} style={{ borderBottom: `1px solid ${LINE}` }}>
                <Column style={{ padding: "9px 0", fontSize: "13px", color: MUTED }}>{k}</Column>
                <Column align="right" style={{ padding: "9px 0", fontSize: "13px", color: INK, fontWeight: 600 }}>
                  {v}
                </Column>
              </Row>
            ))}
          </Section>

          {/* Items */}
          <Section style={{ padding: "24px 32px 0" }}>
            <Text style={{ margin: "0 0 8px", fontSize: "11px", letterSpacing: "1.5px", color: MUTED }}>ITEMS</Text>
            {p.items.map((it, i) => (
              <Row key={i} style={{ borderBottom: `1px solid ${LINE}` }}>
                <Column style={{ padding: "12px 0" }}>
                  <Text style={{ margin: 0, fontSize: "14px", fontWeight: 600, color: INK }}>{it.name}</Text>
                  <Text style={{ margin: "2px 0 0", fontSize: "12px", color: MUTED }}>
                    {[it.option, `${it.quantity} × ${tsh(it.unitPrice)}`].filter(Boolean).join(" · ")}
                  </Text>
                </Column>
                <Column align="right" style={{ padding: "12px 0", fontSize: "14px", color: INK, whiteSpace: "nowrap" }}>
                  {tsh(it.total)}
                </Column>
              </Row>
            ))}
            <Row>
              <Column style={{ padding: "12px 0 4px", fontSize: "14px", color: MUTED }}>Subtotal</Column>
              <Column align="right" style={{ padding: "12px 0 4px", fontSize: "14px", color: INK }}>{tsh(p.subtotal)}</Column>
            </Row>
            <Row>
              <Column style={{ padding: "4px 0", fontSize: "14px", color: MUTED }}>Delivery</Column>
              <Column align="right" style={{ padding: "4px 0", fontSize: "14px", color: INK }}>
                {p.delivery > 0 ? tsh(p.delivery) : "Free"}
              </Column>
            </Row>
            <Row style={{ backgroundColor: "#F9FAFB" }}>
              <Column style={{ padding: "14px 12px", fontSize: "16px", fontWeight: 800, color: INK }}>Total paid</Column>
              <Column align="right" style={{ padding: "14px 12px", fontSize: "18px", fontWeight: 800, color: INK }}>
                {tsh(p.total)}
              </Column>
            </Row>
          </Section>

          {/* Delivery */}
          <Section style={{ padding: "24px 32px 0" }}>
            <Text style={{ margin: "0 0 8px", fontSize: "11px", letterSpacing: "1.5px", color: MUTED }}>DELIVERY TO</Text>
            <Text style={{ margin: 0, fontSize: "14px", lineHeight: "21px", color: INK }}>
              {p.customerName}
              {p.phone ? (
                <>
                  <br />
                  {p.phone}
                </>
              ) : null}
              {p.address ? (
                <>
                  <br />
                  {p.address}
                  {p.city ? `, ${p.city}` : ""}
                </>
              ) : null}
            </Text>
            <Text style={{ margin: "12px 0 0", padding: "12px 14px", backgroundColor: "#FFFBEB", borderRadius: "8px", fontSize: "13px", lineHeight: "19px", color: "#92400E" }}>
              What&apos;s next: we&apos;ll call or WhatsApp you on your mobile number to arrange free delivery.
            </Text>
          </Section>

          <Section style={{ padding: "28px 32px 0" }}>
            <Hr style={{ borderColor: LINE, margin: 0 }} />
          </Section>

          {/* Help */}
          <Section style={{ padding: "20px 32px 28px", textAlign: "center" }}>
            <Text style={{ margin: 0, fontSize: "13px", color: "#374151" }}>Questions about your order?</Text>
            <Text style={{ margin: "6px 0 0", fontSize: "13px" }}>
              <Link href="https://wa.me/255687408191" style={{ color: INK, fontWeight: 700 }}>
                WhatsApp 0687 408 191
              </Link>
              <span style={{ color: MUTED }}>{"  ·  "}</span>
              <Link href="https://www.instagram.com/quantum_razer/" style={{ color: INK, fontWeight: 700 }}>
                @quantum_razer
              </Link>
            </Text>
            <Text style={{ margin: "14px 0 0", fontSize: "12px", color: MUTED }}>
              <Link href={site} style={{ color: MUTED }}>
                www.quantumrazer.com
              </Link>{" "}
              · Quantum Razer, Mwenge, Dar es Salaam
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export default PaymentReceipt;
