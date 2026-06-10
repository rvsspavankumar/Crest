"use client";

import Link from "next/link";
import { useDebts } from "@/hooks/useDebts";
import { LoadingState, EmptyState, ErrorBanner } from "@/components/ui/States";
import SummaryStrip from "@/components/dashboard/SummaryStrip";
import UtilizationCard from "@/components/dashboard/UtilizationCard";
import PromoWarning from "@/components/dashboard/PromoWarning";
import UpcomingStrip from "@/components/dashboard/UpcomingStrip";

export default function DashboardPage() {
  const { debts, cards, loans, payments, paymentsByMonth, loading, error } = useDebts();

  if (loading) return <LoadingState label="Decrypting your data…" />;

  if (error) return <ErrorBanner message={error} />;

  if (debts.length === 0) {
    return (
      <EmptyState
        title="No debts yet."
        body="Add your first debt to start tracking, or use the import tool to seed your existing data."
        action={
          <div className="flex gap-3 justify-center flex-wrap">
            <Link
              href="/cards"
              className="bg-warm-300 text-ink-900 px-5 py-2.5 rounded text-sm font-bold uppercase tracking-wider"
            >
              Add a card
            </Link>
            <Link
              href="/loans"
              className="border border-ink-500 text-warm-200 px-5 py-2.5 rounded text-sm font-semibold uppercase tracking-wider"
            >
              Add a loan
            </Link>
          </div>
        }
      />
    );
  }

  const totalOwed = debts.reduce((s, d) => s + d.principal, 0);
  const cardsTotal = cards.reduce((s, d) => s + d.principal, 0);
  const loansTotal = loans.reduce((s, d) => s + d.principal, 0);
  const monthlyMin = debts.filter((d) => d.principal > 0).reduce((s, d) => s + d.minPayment, 0);
  const principalPaid = payments
    .filter((p) => !p.isInterestOnly)
    .reduce((s, p) => s + p.principalReduction, 0);

  return (
    <>
      <SummaryStrip
        totalOwed={totalOwed}
        cardsTotal={cardsTotal}
        loansTotal={loansTotal}
        monthlyMin={monthlyMin}
        principalPaid={principalPaid}
      />
      <UtilizationCard debts={debts} />
      <PromoWarning debts={debts} />
      <UpcomingStrip debts={debts} paymentsByMonth={paymentsByMonth} />

      <div className="grid md:grid-cols-2 gap-4 mt-4">
        <Link
          href="/cards"
          className="surface p-5 hover:border-warm-300 transition-colors block"
        >
          <div className="eyebrow text-warm-300 mb-1.5">Credit Cards</div>
          <div className="font-serif text-2xl text-warm-50">{cards.filter(c => c.principal > 0).length} active</div>
          <div className="text-xs text-warm-200 mt-1 italic font-serif">View and pay → </div>
        </Link>
        <Link
          href="/loans"
          className="surface p-5 hover:border-warm-300 transition-colors block"
        >
          <div className="eyebrow text-warm-300 mb-1.5">Student Loans</div>
          <div className="font-serif text-2xl text-warm-50">{loans.filter(l => l.principal > 0).length} active</div>
          <div className="text-xs text-warm-200 mt-1 italic font-serif">View and pay → </div>
        </Link>
      </div>
    </>
  );
}
