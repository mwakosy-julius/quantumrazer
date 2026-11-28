import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Html,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";

export type SellerAlertProps = {
  orderNumber: string;
  paidAt: Date;
  total: number;
  paymentMethod: string;
  customerName: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  items: { name: string; option?: string | null; quantity: number }[];
  adminUrl: string;
};

const INK = "#111111";
const MUTED = "#6B7280";
const LINE = "#E5E7EB";
const font = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const tsh = (n: number) => `TSh ${Math.round(n).toLocaleString("en-US")}`;

/** Sent to the shop owner as soon as Snippe confirms a payment. */
export function SellerOrderAlert(p: SellerAlertProps) {
  const digits = (p.phone ?? "").replace(/\D/g, "");
  const first = p.customerName.split(/\s+/)[0];
  const waText = encodeURIComponent(
    `Hello ${first}, this is Quantum Razer. We've received your payment for order ${p.orderNumber}. When is a good time to deliver${p.address ? ` to ${p.address}` : ""}?`,
  );
  const when = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Dar_es_Salaam",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(p.paidAt);

  return (
    <Html>
      <Head />
      <Preview>{`New paid order ${p.orderNumber}: ${tsh(p.total)} — deliver to ${p.customerName}`}</Preview>
      <Body
        style={{
          backgroundColor: "#F3F4F6",
          fontFamily: font,
          margin: 0,
          padding: "20px 0",
        }}
      >
        <Container
          style={{
            maxWidth: "520px",
            margin: "0 auto",
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            overflow: "hidden",
          }}
        >
          <Section style={{ backgroundColor: "#FFD400", padding: "22px 28px" }}>
            <Text
              style={{
                margin: 0,
                fontSize: "12px",
                letterSpacing: "1.5px",
                color: INK,
              }}
            >
              NEW PAID ORDER · DELIVERY NEEDED
            </Text>
            <Text
              style={{
                margin: "6px 0 0",
                fontSize: "28px",
                fontWeight: 900,
                color: INK,
              }}
            >
              {tsh(p.total)}
            </Text>
            <Text style={{ margin: "4px 0 0", fontSize: "13px", color: INK }}>
              {p.orderNumber} · {p.paymentMethod} · {when}
            </Text>
          </Section>

          <Section style={{ padding: "22px 28px 0" }}>
            <Text
              style={{
                margin: "0 0 6px",
                fontSize: "11px",
                letterSpacing: "1.5px",
                color: MUTED,
              }}
            >
              DELIVER TO
            </Text>
            <Text
              style={{
                margin: 0,
                fontSize: "17px",
                fontWeight: 700,
                color: INK,
              }}
            >
              {p.customerName}
            </Text>
            <Text
              style={{
                margin: "4px 0 0",
                fontSize: "15px",
                lineHeight: "22px",
                color: INK,
              }}
            >
              {p.phone}
              {p.address ? (
                <>
                  <br />
                  {p.address}
                  {p.city ? `, ${p.city}` : ""}
                </>
              ) : null}
              {p.email ? (
                <>
                  <br />
                  <span style={{ color: MUTED }}>{p.email}</span>
                </>
              ) : null}
            </Text>
            {digits ? (
              <Row style={{ marginTop: "14px" }}>
                <Column style={{ paddingRight: "6px" }}>
                  <Button
                    href={`tel:+${digits}`}
                    style={{
                      display: "block",
                      textAlign: "center",
                      backgroundColor: INK,
                      color: "#FFFFFF",
                      borderRadius: "999px",
                      padding: "12px 0",
                      fontSize: "14px",
                      fontWeight: 700,
                    }}
                  >
                    Call customer
                  </Button>
                </Column>
                <Column style={{ paddingLeft: "6px" }}>
                  <Button
                    href={`https://wa.me/${digits}?text=${waText}`}
                    style={{
                      display: "block",
                      textAlign: "center",
                      backgroundColor: "#25D366",
                      color: INK,
                      borderRadius: "999px",
                      padding: "12px 0",
                      fontSize: "14px",
                      fontWeight: 700,
                    }}
                  >
                    WhatsApp customer
                  </Button>
                </Column>
              </Row>
            ) : null}
          </Section>

          <Section style={{ padding: "22px 28px 0" }}>
            <Text
              style={{
                margin: "0 0 6px",
                fontSize: "11px",
                letterSpacing: "1.5px",
                color: MUTED,
              }}
            >
              PACK THESE ITEMS
            </Text>
            {p.items.map((it, i) => (
              <Row key={i} style={{ borderBottom: `1px solid ${LINE}` }}>
                <Column
                  style={{ padding: "10px 0", fontSize: "15px", color: INK }}
                >
                  <strong>{it.quantity} ×</strong> {it.name}
                  {it.option ? (
                    <span style={{ color: MUTED }}> · {it.option}</span>
                  ) : null}
                </Column>
              </Row>
            ))}
          </Section>

          <Section style={{ padding: "22px 28px 26px" }}>
            <Button
              href={p.adminUrl}
              style={{
                display: "block",
                textAlign: "center",
                border: `1px solid ${INK}`,
                color: INK,
                borderRadius: "999px",
                padding: "12px 0",
                fontSize: "14px",
                fontWeight: 700,
              }}
            >
              Open order in admin
            </Button>
            <Text
              style={{
                margin: "12px 0 0",
                fontSize: "12px",
                color: MUTED,
                textAlign: "center",
              }}
            >
              After delivering, set the order to Delivered in admin. The
              customer has already received their receipt.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export default SellerOrderAlert;
