// Debt payoff simulator.
//
// Given a set of debts and a monthly "extra payment" budget (in addition
// to minimums on every debt), simulate month-by-month until everything
// is paid off. Returns timeline data for charting and a payoff date per debt.

import type { Debt } from "@/types/debt";
import { monthlyInterest } from "./interest";

export type Strategy = "avalanche" | "snowball";

export interface SimulationMonth {
  month: number; // 0-indexed from "now"
  totalRemaining: number;
  totalInterestAccrued: number;
  totalPaid: number;
  perDebt: Record<string, number>;
}

export interface SimulatedDebt {
  id: string;
  name: string;
  apr: number;
  principal: number;
  paidOffMonth: number | null;
}

export interface SimulationResult {
  months: SimulationMonth[];
  debts: SimulatedDebt[];
  totalInterestPaid: number;
  totalPaymentsMade: number;
  payoffMonth: number; // 0-indexed
  cappedOut: boolean;
}

const MAX_MONTHS = 600; // 50 years

export function simulatePayoff(
  debts: Debt[],
  extraBudgetPerMonth: number,
  strategy: Strategy
): SimulationResult {
  // Active debts only — and clone so we don't mutate inputs
  const active = debts
    .filter((d) => d.principal > 0.01)
    .map((d) => ({
      id: d.id,
      name: d.name,
      apr: d.apr,
      minPayment: d.minPayment,
      balance: d.principal,
      paidOffMonth: null as number | null,
    }));

  const sortFn = (a: typeof active[0], b: typeof active[0]) => {
    if (strategy === "avalanche") return b.apr - a.apr;
    // snowball: smallest *current* balance first
    return a.balance - b.balance;
  };

  const months: SimulationMonth[] = [];
  let monthIdx = 0;
  let totalInterestPaid = 0;
  let totalPaymentsMade = 0;

  while (active.some((d) => d.balance > 0.01) && monthIdx < MAX_MONTHS) {
    const monthData: SimulationMonth = {
      month: monthIdx,
      totalRemaining: 0,
      totalInterestAccrued: 0,
      totalPaid: 0,
      perDebt: {},
    };

    // 1. Accrue interest
    for (const d of active) {
      if (d.balance > 0.01) {
        const i = monthlyInterest(d.balance, d.apr);
        d.balance += i;
        monthData.totalInterestAccrued += i;
      }
    }
    totalInterestPaid += monthData.totalInterestAccrued;

    // 2. Pay minimums on every active debt
    const unpaid = active.filter((d) => d.balance > 0.01);
    let pool = unpaid.reduce((s, d) => s + Math.min(d.minPayment, d.balance), 0) + extraBudgetPerMonth;

    for (const d of unpaid) {
      const pay = Math.min(d.minPayment, d.balance, pool);
      d.balance -= pay;
      pool -= pay;
      monthData.totalPaid += pay;
    }

    // 3. Spill extra into the priority debt (by strategy)
    let stillUnpaid = active.filter((d) => d.balance > 0.01).sort(sortFn);
    while (stillUnpaid.length > 0 && pool > 0.01) {
      const focus = stillUnpaid[0];
      const extra = Math.min(pool, focus.balance);
      focus.balance -= extra;
      pool -= extra;
      monthData.totalPaid += extra;
      // Recompute in case focus is now paid off
      stillUnpaid = active.filter((d) => d.balance > 0.01).sort(sortFn);
    }

    totalPaymentsMade += monthData.totalPaid;

    // 4. Record state + mark payoffs
    for (const d of active) {
      monthData.perDebt[d.id] = Math.max(0, d.balance);
      monthData.totalRemaining += Math.max(0, d.balance);
      if (d.balance <= 0.01 && d.paidOffMonth === null) {
        d.paidOffMonth = monthIdx;
        d.balance = 0;
      }
    }

    months.push(monthData);
    monthIdx++;
  }

  return {
    months,
    debts: active.map((d) => ({
      id: d.id,
      name: d.name,
      apr: d.apr,
      principal: debts.find((x) => x.id === d.id)!.principal,
      paidOffMonth: d.paidOffMonth,
    })),
    totalInterestPaid,
    totalPaymentsMade,
    payoffMonth: monthIdx,
    cappedOut: monthIdx >= MAX_MONTHS,
  };
}
