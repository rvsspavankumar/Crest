import { Suspense } from "react";
import UnlockPrompt from "@/components/auth/UnlockPrompt";

export default function UnlockPage() {
  return (
    <Suspense fallback={<div className="text-warm-200">Loading…</div>}>
      <UnlockPrompt />
    </Suspense>
  );
}
