"use client";

// Client component that wraps protected app pages.
// If the DEK isn't in memory (e.g. after a page refresh), it redirects
// to /unlock so the user can re-derive the key from their password.

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useUnlock } from "@/hooks/useUnlock";

export default function UnlockGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isUnlocked } = useUnlock();

  useEffect(() => {
    if (!isUnlocked) {
      const unlockUrl = `/unlock?next=${encodeURIComponent(pathname)}`;
      router.replace(unlockUrl);
    }
  }, [isUnlocked, pathname, router]);

  if (!isUnlocked) {
    return (
      <div className="text-warm-200 text-sm">
        Redirecting to unlock…
      </div>
    );
  }

  return <>{children}</>;
}
