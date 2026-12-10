// app/login/page.tsx
// Convenience alias so /login always lands on the private access portal,
// which hosts the credentials form and the one-click demo login buttons.
// Query parameters (e.g. ?callbackUrl=/wishlist) are forwarded so shared or
// hand-typed /login links keep their post-login destination.

import { redirect } from "next/navigation";

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage(props: LoginPageProps) {
  const params = await props.searchParams;
  const forwarded = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === "string") {
      forwarded.set(key, first);
    }
  }
  const query = forwarded.toString();
  redirect(`/account${query ? `?${query}` : ""}`);
}
