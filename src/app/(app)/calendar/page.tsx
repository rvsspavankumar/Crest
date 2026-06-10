"use client";

import { useDebts } from "@/hooks/useDebts";
import { LoadingState, ErrorBanner } from "@/components/ui/States";
import CalendarView from "@/components/calendar/CalendarView";

export default function CalendarPage() {
  const { debts, paymentsByMonth, loading, error } = useDebts();
  if (loading) return <LoadingState />;
  if (error) return <ErrorBanner message={error} />;
  return (
    <>
      <h1 className="font-serif text-4xl tracking-tight mb-6">Calendar</h1>
      <CalendarView debts={debts} paymentsByMonth={paymentsByMonth} />
    </>
  );
}
