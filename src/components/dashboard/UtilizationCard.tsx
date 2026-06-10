import { fmt, fmtShort } from "@/lib/domain/format";
import { computeUtilization, utilizationColor } from "@/lib/domain/utilization";
import type { Debt } from "@/types/debt";

export default function UtilizationCard({ debts }: { debts: Debt[] }) {
  const summary = computeUtilization(debts);
  const color = utilizationColor(summary.overall);

  if (summary.totalLimit === 0) return null;

  return (
    <section className="surface p-6 mb-6">
      <div className="flex justify-between items-start mb-5 flex-wrap gap-3">
        <div>
          <div className="eyebrow mb-2">Credit Utilization</div>
          <div className="flex items-baseline gap-3">
            <span className="font-serif text-4xl font-medium" style={{ color }}>
              {summary.overall.toFixed(1)}%
            </span>
            <span
              className="text-sm uppercase tracking-wider italic font-serif"
              style={{ color }}
            >
              {summary.status}
            </span>
          </div>
        </div>
        <div className="text-right font-serif">
          <div className="text-warm-50 text-lg">
            {fmt(summary.totalBalance)}{" "}
            <span className="text-neutral-500">/ {fmtShort(summary.totalLimit)}</span>
          </div>
          <div className="text-xs text-warm-200 italic mt-1">
            {summary.overall > 30
              ? "Keep below 30% to protect your credit score"
              : "Below 30% is good for your credit score"}
          </div>
        </div>
      </div>

      {/* Overall bar */}
      <div className="relative h-2 bg-ink-900 border border-ink-700 rounded overflow-hidden mb-5">
        <div
          className="h-full transition-all duration-500"
          style={{
            width: `${Math.min(summary.overall, 100)}%`,
            background: color,
          }}
        />
        <div
          className="absolute top-0 bottom-0 w-px bg-ink-500"
          style={{ left: "30%" }}
          title="30% threshold"
        />
      </div>

      {/* Per-card bars */}
      <div className="flex flex-col gap-2">
        {summary.perCard.map((c) => (
          <div
            key={c.id}
            className="grid items-center gap-3 text-sm"
            style={{ gridTemplateColumns: "140px 1fr 50px" }}
          >
            <div className="text-warm-200 truncate text-xs">{c.name}</div>
            <div className="h-1 bg-ink-900 rounded overflow-hidden">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${Math.min(c.utilization, 100)}%`,
                  background: utilizationColor(c.utilization),
                }}
              />
            </div>
            <div className="text-right text-warm-200 text-xs tabular-nums">
              {c.utilization.toFixed(0)}%
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
