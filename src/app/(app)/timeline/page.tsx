"use client";

import { useDebts } from "@/hooks/useDebts";
import { LoadingState, ErrorBanner } from "@/components/ui/States";
import TimelineView from "@/components/timeline/TimelineView";

export default function TimelinePage() {
  const { debts, loading, error } = useDebts();
  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} />;
  return (
    <>
      <h1 className="font-serif text-4xl tracking-tight mb-6">Payoff Timeline</h1>
      <TimelineView debts={debts} />
    </>
  );
}
