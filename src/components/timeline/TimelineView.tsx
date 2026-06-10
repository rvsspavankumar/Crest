"use client";

import { useState, useMemo } from "react";
import { fmt, fmtShort, formatPayoffDuration } from "@/lib/domain/format";
import { simulatePayoff, type Strategy } from "@/lib/domain/payoff";
import type { Debt } from "@/types/debt";

export default function TimelineView({ debts }: { debts: Debt[] }) {
  const [extraBudget, setExtraBudget] = useState(500);
  const [strategy, setStrategy] = useState<Strategy>("avalanche");
  const [input, setInput] = useState("500");

  const sim = useMemo(
    () => simulatePayoff(debts, extraBudget, strategy),
    [debts, extraBudget, strategy]
  );

  const today = new Date();
  const projectedDate = new Date(
    today.getFullYear(),
    today.getMonth() + sim.payoffMonth,
    1
  );
  const totalDebt = debts.reduce((s, d) => s + d.principal, 0);
  const sampleEvery = Math.max(1, Math.floor(sim.months.length / 60));
  const chartPoints = sim.months.filter(
    (_, i) => i % sampleEvery === 0 || i === sim.months.length - 1
  );

  if (debts.filter((d) => d.principal > 0.01).length === 0) {
    return (
      <div className="surface p-12 text-center text-warm-200 italic font-serif">
        Add some debts to see your payoff projection.
      </div>
    );
  }

  return (
    <section className="surface p-6">
      {/* Hero */}
      <div
        className="flex justify-between items-start gap-6 p-6 border rounded mb-6 flex-wrap"
        style={{
          background: "linear-gradient(135deg, #1a1612 0%, #14110d 100%)",
          borderColor: "#2a2520",
        }}
      >
        <div className="flex-1 min-w-[240px]">
          <div className="eyebrow mb-2">Projected Debt-Free</div>
          <div className="font-serif text-warm-300 text-4xl leading-tight tracking-tight">
            {projectedDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </div>
          <div className="text-warm-200 text-sm italic font-serif mt-2">
            {formatPayoffDuration(sim.payoffMonth)}
            {sim.cappedOut && " (timeline exceeded 50 years)"}
          </div>
        </div>
        <div className="flex gap-8">
          <Metric label="Total Interest" value={fmt(sim.totalInterestPaid)} color="text-bad" />
          <Metric label="Total Paid" value={fmt(sim.totalPaymentsMade)} />
        </div>
      </div>

      {/* Controls */}
      <div className="grid gap-6 p-5 bg-ink-900 border border-ink-700 rounded mb-6">
        <div>
          <label className="eyebrow block mb-2">Extra per month (above minimums)</label>
          <div className="flex gap-2 max-w-xs mb-3">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 font-serif">$</span>
              <input
                type="number"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onBlur={() => setExtraBudget(Math.max(0, parseFloat(input) || 0))}
                onKeyDown={(e) =>
                  e.key === "Enter" && setExtraBudget(Math.max(0, parseFloat(input) || 0))
                }
                className="w-full bg-ink-900 border border-ink-500 rounded pl-7 pr-3 py-2 text-warm-50"
              />
            </div>
            <button
              onClick={() => setExtraBudget(Math.max(0, parseFloat(input) || 0))}
              className="bg-warm-300 text-ink-900 px-4 rounded text-sm font-bold uppercase tracking-wider"
            >
              Apply
            </button>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {[0, 200, 500, 1000, 1500, 2000, 2500].map((amt) => (
              <button
                key={amt}
                onClick={() => {
                  setExtraBudget(amt);
                  setInput(String(amt));
                }}
                className={`border rounded px-2.5 py-1 text-xs ${
                  extraBudget === amt
                    ? "border-warm-300 bg-warm-300/10 text-warm-300"
                    : "border-ink-600 text-neutral-500"
                }`}
              >
                {amt === 0 ? "Min only" : `+${fmtShort(amt)}`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="eyebrow block mb-2">Strategy</label>
          <div className="grid grid-cols-2 gap-3">
            <StrategyButton
              active={strategy === "avalanche"}
              onClick={() => setStrategy("avalanche")}
              title="Avalanche"
              hint="Highest APR first · saves most money"
            />
            <StrategyButton
              active={strategy === "snowball"}
              onClick={() => setStrategy("snowball")}
              title="Snowball"
              hint="Smallest balance first · faster wins"
            />
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="mb-6">
        <div className="eyebrow mb-3">Total Balance Over Time</div>
        <div className="bg-ink-900 border border-ink-700 rounded p-4">
          <svg
            viewBox={`0 0 ${Math.max(chartPoints.length * 10, 100)} 200`}
            preserveAspectRatio="none"
            className="w-full h-44 block"
          >
            <defs>
              <linearGradient id="balgrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4a574" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#d4a574" stopOpacity="0" />
              </linearGradient>
            </defs>
            {chartPoints.length > 1 && totalDebt > 0 && (
              <>
                <polygon
                  fill="url(#balgrad)"
                  points={
                    `0,200 ` +
                    chartPoints
                      .map(
                        (p, i) =>
                          `${i * 10},${200 - (p.totalRemaining / totalDebt) * 195}`
                      )
                      .join(" ") +
                    ` ${(chartPoints.length - 1) * 10},200`
                  }
                />
                <polyline
                  fill="none"
                  stroke="#d4a574"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                  points={chartPoints
                    .map(
                      (p, i) =>
                        `${i * 10},${200 - (p.totalRemaining / totalDebt) * 195}`
                    )
                    .join(" ")}
                />
              </>
            )}
          </svg>
          <div className="flex justify-between mt-2 text-xs text-neutral-500 font-serif italic">
            <span>Now · {fmt(totalDebt)}</span>
            <span>
              {projectedDate.toLocaleDateString("en-US", { month: "short", year: "2-digit" })}{" "}
              · $0
            </span>
          </div>
        </div>
      </div>

      {/* Payoff order list */}
      <div className="bg-ink-900 border border-ink-700 rounded p-5">
        <div className="eyebrow mb-4">Payoff Order & Dates</div>
        {[...sim.debts]
          .sort((a, b) => (a.paidOffMonth ?? 9999) - (b.paidOffMonth ?? 9999))
          .map((d, idx) => {
            const payoffDate =
              d.paidOffMonth !== null
                ? new Date(today.getFullYear(), today.getMonth() + d.paidOffMonth + 1, 1)
                : null;
            return (
              <div
                key={d.id}
                className="grid items-center gap-4 py-3 border-b border-ink-700 last:border-b-0"
                style={{ gridTemplateColumns: "32px 1fr auto" }}
              >
                <div className="font-serif text-2xl text-warm-300 text-center">{idx + 1}</div>
                <div>
                  <div className="font-semibold text-warm-50">{d.name}</div>
                  <div className="text-xs text-warm-200">
                    {fmt(d.principal)} · {d.apr.toFixed(2)}% APR
                  </div>
                </div>
                <div className="text-right">
                  {payoffDate ? (
                    <>
                      <div className="font-serif text-warm-50">
                        {payoffDate.toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                      </div>
                      <div className="text-xs text-warm-200">
                        in {formatPayoffDuration(d.paidOffMonth!)}
                      </div>
                    </>
                  ) : (
                    <span className="text-neutral-500 italic text-sm">over 50 yrs</span>
                  )}
                </div>
              </div>
            );
          })}
      </div>
    </section>
  );
}

function Metric({ label, value, color = "text-warm-50" }: { label: string; value: string; color?: string }) {
  return (
    <div className="text-right">
      <div className="eyebrow mb-1.5">{label}</div>
      <div className={`font-serif text-2xl ${color}`}>{value}</div>
    </div>
  );
}

function StrategyButton({
  active,
  onClick,
  title,
  hint,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  hint: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-start gap-1 px-4 py-3 border rounded text-left transition-colors ${
        active
          ? "border-warm-300 bg-warm-300/10 text-warm-300"
          : "border-ink-600 text-neutral-500"
      }`}
    >
      <span className="text-sm font-semibold uppercase tracking-wider">{title}</span>
      <span className="text-xs italic font-serif text-neutral-500 normal-case">{hint}</span>
    </button>
  );
}
