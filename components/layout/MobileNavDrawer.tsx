"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";

import { QuantumRazerLogo } from "@/components/brand/QuantumRazerLogo";
import { CONTACT } from "@/lib/constants";
import type { NavItem } from "@/lib/nav";

export function MobileNavDrawer({
  open,
  onClose,
  navItems,
}: {
  open: boolean;
  onClose: () => void;
  navItems: NavItem[];
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-[10000] bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-0 z-[10001] flex flex-col bg-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex h-nav shrink-0 items-center justify-between border-b border-grey-200 px-6">
              <QuantumRazerLogo
                size="nav"
                theme="light"
                href="/"
                onNavigate={onClose}
              />
              <button
                type="button"
                className="p-2 text-black"
                aria-label="Close"
                onClick={onClose}
              >
                ✕
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex w-full items-center justify-between border-b border-grey-200 px-6 py-4 text-left"
                  onClick={onClose}
                >
                  <span className="text-[18px] font-medium text-black">
                    {item.label}
                  </span>
                  <span className="text-[18px] text-grey-300">›</span>
                </Link>
              ))}
              <div className="border-b border-grey-200 px-6 py-4">
                <Link
                  href="/account/wishlist"
                  className="block py-2 text-[16px] text-black"
                  onClick={onClose}
                >
                  Wishlist
                </Link>
                <Link
                  href="/help"
                  className="block py-2 text-[16px] text-black"
                  onClick={onClose}
                >
                  Help
                </Link>
                <a
                  href={CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block py-2 text-[16px] text-black"
                  onClick={onClose}
                >
                  Chat on WhatsApp
                </a>
              </div>
              <div className="px-6 py-4">
                <Link
                  href="/login"
                  className="block py-2 text-[16px] text-black"
                  onClick={onClose}
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="block py-2 text-[16px] text-black"
                  onClick={onClose}
                >
                  Join Us
                </Link>
              </div>
            </nav>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
