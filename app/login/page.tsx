// app/login/page.tsx
// Convenience alias so /login always lands on the private access portal,
// which hosts the credentials form and the one-click demo login buttons.

import { redirect } from "next/navigation";

export default function LoginPage() {
  redirect("/account");
}
