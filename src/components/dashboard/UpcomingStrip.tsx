import Link from "next/link";
import { fmt } from "@/lib/domain/format";
import { ymKeyFromDate } from "@/lib/domain/format";
import type { Debt, Payment } from "@/types/debt";

export default function UpcomingStrip({
  debts,
  paymentsByMonth,
}: {
  debts: Debt[];
  paymentsByMonth: Record<string, Payment[]>;
}) {
  const today = new Date();
  const thisMonthKey = ymKeyFromDate(today);

  const upcoming = debts
    .filter((d) => d.principal > 0.01)
    .map((d) => {
      const paidThisMonth = (paymentsByMonth[thisMonthKey] || []).some(
        (h) => h.debtId === d.id && !h.isInterestOnly
      );
      let dueDate = new Date(today.getFullYear(), today.getMonth(), d.dueDay);
      if (paidThisMonth || dueDate < today) {
        dueDate = new Date(today.getFullYear(), today.getMonth() + 1, d.dueDay);
      }
      const daysUntil = Math.ceil(
        (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );
      return { ...d, dueDate, daysUntil, paidThisMonth };
    })
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, 6);

  if (upcoming.length === 0) return null;

  return (
    <section className="surface p-5 mb-6">
      <div className="flex justify-between items-center mb-4">
        <div className="eyebrow">Next Up</div>
        <Link href="/calendar" className="text-warm-300 text-xs hover:underline">
          Full calendar →
        </Link>
      </div>
      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
        {upcoming.map((u) => {
          const borderColor = u.paidThisMonth
            ? "border-good/40"
            : u.daysUntil <= 3
            ? "border-bad/60"
            : u.daysUntil <= 7
            ? "border-warm-300/60"
            : "border-ink-600";
          const statusColor = u.paidThisMonth
            ? "text-good"
            : u.daysUntil <= 3
            ? "text-bad"
            : u.daysUntil <= 7
            ? "text-warm-300"
            : "text-neutral-500";

          return (
            <div key={u.id} className={`p-3 bg-ink-900 border rounded ${borderColor}`}>
              <div className="text-sm font-semibold text-warm-50 truncate">{u.name}</div>
              <div className="text-xs text-warm-200 italic font-serif mt-0.5">
                {u.dueDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </div>
              <div className={`text-xs font-semibold mt-1 ${statusColor}`}>
                {u.paidThisMonth ? "✓ next " : ""}
                {u.daysUntil === 0
                  ? "today"
                  : u.daysUntil === 1
                  ? "tomorrow"
                  : `in ${u.daysUntil}d`}
              </div>
              <div className="font-serif text-warm-300 text-sm mt-1.5">
                {fmt(u.minPayment)}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
