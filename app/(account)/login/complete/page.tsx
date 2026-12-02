"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

import { mergeGuestCartAction } from "@/actions/cart.actions";

function safePath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("://")) return "/account";
  return raw;
}

/** After Google sign-in: keep anything already in the guest bag, then continue. */
function Complete() {
  const router = useRouter();
  const next = safePath(useSearchParams().get("next"));
  useEffect(() => {
    void mergeGuestCartAction({}).finally(() => {
      router.refresh();
      router.replace(next);
    });
  }, [next, router]);
  return <div className="mx-auto max-w-[400px] py-24 text-center text-grey-500">Signing you in…</div>;
}

export default function LoginCompletePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[400px] py-24 text-center text-grey-500">Signing you in…</div>}>
      <Complete />
    </Suspense>
  );
}
