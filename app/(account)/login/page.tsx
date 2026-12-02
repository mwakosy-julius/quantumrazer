import { Suspense } from "react";

import { googleEnabled } from "@/lib/auth";

import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[400px] py-24 text-center text-grey-500">Loading…</div>}>
      <LoginForm googleEnabled={googleEnabled} />
    </Suspense>
  );
}
