"use client";

import { useState } from "react";
import { useDebts } from "@/hooks/useDebts";
import { LoadingState, EmptyState, ErrorBanner } from "@/components/ui/States";
import UtilizationCard from "@/components/dashboard/UtilizationCard";
import PromoWarning from "@/components/dashboard/PromoWarning";
import DebtCard from "@/components/debt/DebtCard";
import AddDebtForm from "@/components/debt/AddDebtForm";

export default function CardsPage() {
  const { cards, debts, payments, paymentsByMonth, loading, error } = useDebts();
  const [showAdd, setShowAdd] = useState(false);

  if (loading) return <LoadingState label="Decrypting cards…" />;
  if (error) return <ErrorBanner message={error} />;

  // Sort by avalanche order: highest APR with balance first, $0 cards last
  const sorted = [...cards].sort((a, b) => {
    if (a.principal === 0 && b.principal > 0) return 1;
    if (b.principal === 0 && a.principal > 0) return -1;
    return b.apr - a.apr;
  });

  return (
    <>
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <h1 className="font-serif text-4xl tracking-tight">Credit Cards</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="bg-warm-300 text-ink-900 px-4 py-2 rounded text-sm font-bold uppercase tracking-wider"
        >
          + Add card
        </button>
      </div>

      {cards.length === 0 ? (
        <EmptyState
          title="No credit cards yet."
          body="Track your credit cards to see utilization, promo deadlines, and your payoff path."
          action={
            <button
              onClick={() => setShowAdd(true)}
              className="bg-warm-300 text-ink-900 px-5 py-2.5 rounded text-sm font-bold uppercase tracking-wider"
            >
              Add your first card
            </button>
          }
        />
      ) : (
        <>
          <UtilizationCard debts={debts} />
          <PromoWarning debts={debts} />
          <div
            className="grid gap-4"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))" }}
          >
            {sorted.map((c, idx) => (
              <DebtCard
                key={c.id}
                debt={c}
                priority={idx + 1}
                payments={payments}
                paymentsByMonth={paymentsByMonth}
                focused={idx === 0 && c.principal > 0}
              />
            ))}
          </div>
        </>
      )}

      {showAdd && <AddDebtForm onClose={() => setShowAdd(false)} />}
    </>
  );
}
