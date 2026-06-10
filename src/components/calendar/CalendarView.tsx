"use client";

import { useState, useMemo } from "react";
import { fmt, monthNames, ymKey } from "@/lib/domain/format";
import type { Debt, Payment } from "@/types/debt";

export default function CalendarView({
  debts,
  paymentsByMonth,
}: {
  debts: Debt[];
  paymentsByMonth: Record<string, Payment[]>;
}) {
  const today = new Date();
  const [calMonth, setCalMonth] = useState({
    y: today.getFullYear(),
    m: today.getMonth(),
  });

  const { y, m } = calMonth;
  const firstDay = new Date(y, m, 1);
  const lastDay = new Date(y, m + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startWeekday = firstDay.getDay();
  const isCurrentMonth = today.getFullYear() === y && today.getMonth() === m;
  const monthKey = ymKey(y, m);
  const monthPayments = (paymentsByMonth[monthKey] || []).filter((p) => !p.isInterestOnly);

  const dayEvents = useMemo(() => {
    const map: Record<number, { due: Array<Debt & { paid: boolean }>; paid: Payment[] }> = {};
    debts
      .filter((d) => d.principal > 0.01)
      .forEach((d) => {
        const day = Math.min(d.dueDay, daysInMonth);
        if (!map[day]) map[day] = { due: [], paid: [] };
        const paid = monthPayments.some((p) => p.debtId === d.id);
        map[day].due.push({ ...d, paid });
      });
    monthPayments.forEach((p) => {
      const day = new Date(p.date).getDate();
      if (!map[day]) map[day] = { due: [], paid: [] };
      map[day].paid.push(p);
    });
    return map;
  }, [debts, monthPayments, daysInMonth]);

  const prevMonth = () => {
    const d = new Date(y, m - 1, 1);
    setCalMonth({ y: d.getFullYear(), m: d.getMonth() });
  };
  const nextMonth = () => {
    const d = new Date(y, m + 1, 1);
    setCalMonth({ y: d.getFullYear(), m: d.getMonth() });
  };
  const goToday = () =>
    setCalMonth({ y: today.getFullYear(), m: today.getMonth() });

  const monthTotalPaid = monthPayments.reduce((s, p) => s + p.amount, 0);
  const monthDueTotal = debts
    .filter((d) => d.principal > 0.01)
    .reduce((s, d) => s + d.minPayment, 0);
  const allPaid =
    debts.filter((d) => d.principal > 0.01).length > 0 &&
    debts
      .filter((d) => d.principal > 0.01)
      .every((d) => monthPayments.some((p) => p.debtId === d.id));

  const cells: (number | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(day);

  return (
    <section className="surface p-6">
      <div className="grid items-center mb-6" style={{ gridTemplateColumns: "auto 1fr auto" }}>
        <button
          onClick={prevMonth}
          className="border border-ink-500 text-warm-300 w-10 h-10 rounded font-serif text-xl"
        >
          ‹
        </button>
        <div className="text-center">
          <h2 className="font-serif text-3xl text-warm-50 tracking-tight">
            {monthNames[m]} {y}
          </h2>
          {!isCurrentMonth && (
            <button onClick={goToday} className="text-xs text-neutral-500 uppercase tracking-wider mt-1">
              Today
            </button>
          )}
        </div>
        <button
          onClick={nextMonth}
          className="border border-ink-500 text-warm-300 w-10 h-10 rounded font-serif text-xl"
        >
          ›
        </button>
      </div>

      <div
        className="grid gap-4 p-4 bg-ink-900 border border-ink-700 rounded mb-6"
        style={{ gridTemplateColumns: "repeat(3, 1fr)" }}
      >
        <Stat label="Due this month" value={fmt(monthDueTotal)} />
        <Stat label="Paid this month" value={fmt(monthTotalPaid)} color="text-good" />
        <Stat
          label="Status"
          value={allPaid ? "All settled" : "Pending"}
          color={allPaid ? "text-good" : "text-warm-300"}
        />
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div
            key={d}
            className="text-center text-[0.65rem] uppercase tracking-[0.2em] text-neutral-600 font-semibold py-2"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day === null) return <div key={`b-${i}`} className="min-h-24" />;
          const isToday = isCurrentMonth && day === today.getDate();
          const isPast = isCurrentMonth && day < today.getDate();
          const events = dayEvents[day];
          const hasDue = events && events.due.length > 0;
          const allDuePaid = hasDue && events.due.every((d) => d.paid);
          const overdue = isPast && hasDue && !allDuePaid;

          return (
            <div
              key={day}
              className={`min-h-24 p-2 bg-ink-900 border rounded flex flex-col gap-1 ${
                isToday ? "border-warm-300 border-2" : "border-ink-700"
              } ${overdue ? "bg-red-950/20" : ""}`}
            >
              <div className="text-xs text-neutral-500 font-medium">{day}</div>
              {events?.due.map((d, di) => (
                <div
                  key={`due-${di}`}
                  className="text-[0.6rem] px-1.5 py-0.5 rounded truncate font-medium"
                  style={{
                    background: d.paid ? "#1a2a1a" : overdue ? "#3a1a1a" : "#2a2520",
                    color: d.paid ? "#7fb069" : overdue ? "#c14545" : "#d4a574",
                    textDecoration: d.paid ? "line-through" : "none",
                  }}
                  title={`${d.name} · ${fmt(d.minPayment)}`}
                >
                  {d.paid ? "✓ " : "• "}
                  {d.name.length > 12 ? d.name.slice(0, 11) + "…" : d.name}
                </div>
              ))}
              {events?.paid
                .filter((p) => !events.due.some((d) => d.id === p.debtId))
                .map((p, pi) => {
                  const debt = debts.find((d) => d.id === p.debtId);
                  return (
                    <div
                      key={`paid-${pi}`}
                      className="text-[0.6rem] px-1.5 py-0.5 rounded truncate bg-green-950/50 text-good"
                    >
                      ✓ {debt?.name || "Payment"}
                    </div>
                  );
                })}
            </div>
          );
        })}
      </div>

      <div className="flex gap-6 mt-5 pt-5 border-t border-ink-600 flex-wrap text-xs text-warm-200">
        <Legend color="#d4a574" label="Due" />
        <Legend color="#7fb069" label="Paid" />
        <Legend color="#c14545" label="Overdue" />
        <Legend color="#d4a574" label="Today" border />
      </div>
    </section>
  );
}

function Stat({ label, value, color = "text-warm-50" }: { label: string; value: string; color?: string }) {
  return (
    <div>
      <div className="eyebrow mb-1.5">{label}</div>
      <div className={`font-serif text-xl ${color}`}>{value}</div>
    </div>
  );
}

function Legend({ color, label, border }: { color: string; label: string; border?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="w-3 h-3 rounded-sm"
        style={{
          background: border ? "transparent" : color,
          border: border ? `2px solid ${color}` : undefined,
        }}
      />
      <span>{label}</span>
    </div>
  );
}
