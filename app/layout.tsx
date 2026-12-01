import type { Metadata, Viewport } from "next";
import { Suspense } from "react";

import { CartDrawer } from "@/components/cart/CartDrawer";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { getShopNav } from "@/lib/nav";
import { getCartItemCount } from "@/lib/data/cart";

import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Quantum Razer | Precision Tech for Creators", template: "%s | Quantum Razer" },
  description:
    "Backpacks and laptop accessories in Mwenge, Dar es Salaam. Free delivery, pay with mobile money or card.",
  icons: {
    icon: [
      { url: "/favicon-32.png", type: "image/png", sizes: "32x32" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Quantum Razer",
    siteName: "Quantum Razer",
    description:
      "Backpacks and laptop accessories in Mwenge, Dar es Salaam. Free delivery, pay with mobile money or card.",
    images: [{ url: "/og-image.svg", width: 1200, height: 630, alt: "Quantum Razer" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#111111",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [cartCount, navItems] = await Promise.all([getCartItemCount(), getShopNav()]);
  // The laptop builder stays in the footer but not in the top bar.
  const topBarItems = navItems.filter((item) => item.href !== "/build");

  return (
    <html lang="en">
      <body className="min-h-screen bg-white antialiased">
        <Providers>
          <AnnouncementBar />
          <Suspense fallback={<div className="h-[60px] border-b border-grey-200 bg-white" aria-hidden />}>
            <Navbar initialCartCount={cartCount} navItems={topBarItems} />
          </Suspense>
          <main className="min-h-[50vh]">{children}</main>
          <Footer shopLinks={navItems} />
          <CartDrawer />
          <WhatsAppButton />
        </Providers>
      </body>
    </html>
  );
}
