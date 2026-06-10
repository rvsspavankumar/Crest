"use client";

import { useState } from "react";
import { useDebts } from "@/hooks/useDebts";
import { LoadingState, EmptyState, ErrorBanner } from "@/components/ui/States";
import DebtCard from "@/components/debt/DebtCard";
import AddDebtForm from "@/components/debt/AddDebtForm";

export default function LoansPage() {
  const { loans, payments, paymentsByMonth, loading, error } = useDebts();
  const [showAdd, setShowAdd] = useState(false);

  if (loading) return <LoadingState label="Decrypting loans…" />;
  if (error) return <ErrorBanner message={error} />;

  const sorted = [...loans].sort((a, b) => b.apr - a.apr);

  return (
    <>
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <h1 className="font-serif text-4xl tracking-tight">Student Loans</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="bg-warm-300 text-ink-900 px-4 py-2 rounded text-sm font-bold uppercase tracking-wider"
        >
          + Add loan
        </button>
      </div>

      {loans.length === 0 ? (
        <EmptyState
          title="No loans yet."
          body="Track your student or personal loans to see total interest cost and accelerate payoff."
          action={
            <button
              onClick={() => setShowAdd(true)}
              className="bg-warm-300 text-ink-900 px-5 py-2.5 rounded text-sm font-bold uppercase tracking-wider"
            >
              Add your first loan
            </button>
          }
        />
      ) : (
        <div
          className="grid gap-4"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))" }}
        >
          {sorted.map((d, idx) => (
            <DebtCard
              key={d.id}
              debt={d}
              priority={idx + 1}
              payments={payments}
              paymentsByMonth={paymentsByMonth}
              focused={idx === 0}
            />
          ))}
        </div>
      )}

      {showAdd && <AddDebtForm onClose={() => setShowAdd(false)} />}
    </>
  );
}
