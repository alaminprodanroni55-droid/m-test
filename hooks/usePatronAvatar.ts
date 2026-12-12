// hooks/usePatronAvatar.ts
// Shared patron-avatar loader for the header and the mobile bottom bar.
// Both chrome components used to fetch /api/patron independently on mount
// and on every session change, doubling the requests. The inflight promise
// is shared module-wide, so simultaneous mounts (header + bottom bar fire
// on the same page load) collapse into one network call, while a session
// change still triggers a fresh fetch for both subscribers.

"use client";

import { useEffect, useState } from "react";

let inflight: Promise<string | null> | null = null;

function fetchPatronAvatar(): Promise<string | null> {
  if (!inflight) {
    inflight = fetch("/api/patron", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { image?: string } | null) => data?.image || null)
      .catch(() => null)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function usePatronAvatar(sessionKey?: string | null): string | null {
  const [avatar, setAvatar] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      void fetchPatronAvatar().then((url) => {
        if (!cancelled) setAvatar(url);
      });
    };

    load();
    window.addEventListener("user-avatar-updated", load);
    return () => {
      cancelled = true;
      window.removeEventListener("user-avatar-updated", load);
    };
  }, [sessionKey]);

  return avatar;
}
