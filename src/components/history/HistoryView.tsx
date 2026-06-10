"use client";

import { useState } from "react";
import { fmt, fmtShort } from "@/lib/domain/format";
import type { Debt, Payment } from "@/types/debt";

export default function HistoryView({
  debts,
  payments,
}: {
  debts: Debt[];
  payments: Payment[];
}) {
  const [filter, setFilter] = useState<string>("all");

  if (payments.length === 0) {
    return (
      <div className="surface p-12 text-center text-warm-200 italic font-serif">
        No payments logged yet. Make your first payment from the cards/loans tabs.
      </div>
    );
  }

  const filtered =
    filter === "all" ? payments : payments.filter((p) => p.debtId === filter);

  const total = filtered.reduce((s, p) => s + p.amount, 0);
  const totalInt = filtered.reduce((s, p) => s + p.interest, 0);
  const totalPrinc = filtered.reduce((s, p) => s + p.principalReduction, 0);

  return (
    <section className="surface p-6">
      <div className="flex justify-between items-start mb-6 flex-wrap gap-4">
        <h2 className="font-serif text-3xl text-warm-50">Payment History</h2>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="bg-ink-900 border border-ink-500 rounded px-3 py-2 text-warm-50 text-sm"
        >
          <option value="all">All debts</option>
          {debts.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 p-4 bg-ink-900 border border-ink-700 rounded mb-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
        <Stat label="Payments" value={`${filtered.length}`} />
        <Stat label="Total paid" value={fmt(total)} />
        <Stat label="Interest" value={fmt(totalInt)} color="text-bad" />
        <Stat label="Principal" value={fmt(totalPrinc)} color="text-good" />
      </div>

      <div className="flex flex-col gap-1.5">
        {filtered.map((p) => {
          const debt = debts.find((d) => d.id === p.debtId);
          return (
            <div
              key={p.id}
              className={`grid gap-3 px-4 py-3 bg-ink-900 border rounded items-center ${
                p.isInterestOnly ? "border-red-900/40 bg-red-950/10" : "border-ink-700"
              }`}
              style={{ gridTemplateColumns: "1.4fr 1fr 1fr" }}
            >
              <div>
                <div className="text-warm-50 font-semibold text-sm">
                  {debt?.name || "Unknown debt"}
                  {p.isInterestOnly && (
                    <span className="text-bad text-[0.6rem] ml-2 tracking-wider">
                      INTEREST ONLY
                    </span>
                  )}
                </div>
                <div className="text-neutral-500 text-xs mt-0.5">
                  {new Date(p.date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </div>
              </div>
              <div className="text-right text-warm-50">
                <div className="font-semibold">
                  {p.isInterestOnly ? "—" : fmt(p.amount)}
                </div>
                <div className="text-xs text-neutral-500 mt-0.5">
                  {p.interest > 0 && (
                    <span className="text-bad">{fmtShort(p.interest)} int</span>
                  )}
                  {p.interest > 0 && p.principalReduction > 0 && " · "}
                  {p.principalReduction > 0 && (
                    <span className="text-good">{fmtShort(p.principalReduction)} princ</span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[0.6rem] uppercase tracking-[0.15em] text-neutral-600 mb-0.5">
                  Balance after
                </div>
                <div className="text-warm-300 font-serif">{fmt(p.balanceAfter)}</div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Stat({ label, value, color = "text-warm-50" }: { label: string; value: string; color?: string }) {
  return (
    <div>
      <div className="eyebrow mb-1">{label}</div>
      <div className={`font-serif text-lg ${color}`}>{value}</div>
    </div>
  );
}
