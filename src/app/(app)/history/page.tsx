"use client";

import { useDebts } from "@/hooks/useDebts";
import { LoadingState, ErrorBanner } from "@/components/ui/States";
import HistoryView from "@/components/history/HistoryView";

export default function HistoryPage() {
  const { debts, payments, loading, error } = useDebts();
  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} />;
  return (
    <>
      <h1 className="font-serif text-4xl tracking-tight mb-6">Payment History</h1>
      <HistoryView debts={debts} payments={payments} />
    </>
  );
}
