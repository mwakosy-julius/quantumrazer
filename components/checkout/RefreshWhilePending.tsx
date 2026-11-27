"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Re-checks the payment every few seconds for up to ~5 minutes. */
export function RefreshWhilePending({ everyMs = 4000, maxTries = 75 }: { everyMs?: number; maxTries?: number }) {
  const router = useRouter();
  useEffect(() => {
    let tries = 0;
    const id = setInterval(() => {
      tries += 1;
      if (tries > maxTries) clearInterval(id);
      else router.refresh();
    }, everyMs);
    return () => clearInterval(id);
  }, [router, everyMs, maxTries]);
  return null;
}
