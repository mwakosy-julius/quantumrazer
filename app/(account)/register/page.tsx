import { googleEnabled } from "@/lib/auth";

import { RegisterForm } from "./RegisterForm";

export default function RegisterPage() {
  return <RegisterForm googleEnabled={googleEnabled} />;
}
