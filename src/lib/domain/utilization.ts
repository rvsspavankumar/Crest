// Credit utilization calculations.
// "Utilization" is the percentage of available credit you're using —
// banks consider 30% the threshold that meaningfully impacts credit score.

import type { Debt } from "@/types/debt";

export interface UtilizationSummary {
  totalBalance: number;
  totalLimit: number;
  overall: number; // percent
  status: "Excellent" | "Healthy" | "Watch" | "High";
  perCard: Array<{
    id: string;
    name: string;
    balance: number;
    limit: number;
    utilization: number;
  }>;
}

export function computeUtilization(debts: Debt[]): UtilizationSummary {
  const cards = debts.filter((d) => d.type === "card");
  const totalBalance = cards.reduce((s, d) => s + d.principal, 0);
  const totalLimit = cards.reduce((s, d) => s + (d.limit ?? 0), 0);
  const overall = totalLimit > 0 ? (totalBalance / totalLimit) * 100 : 0;

  const perCard = cards.map((c) => ({
    id: c.id,
    name: c.name,
    balance: c.principal,
    limit: c.limit ?? 0,
    utilization: c.limit && c.limit > 0 ? (c.principal / c.limit) * 100 : 0,
  }));

  const status =
    overall < 10 ? "Excellent" :
    overall < 30 ? "Healthy" :
    overall < 50 ? "Watch" : "High";

  return { totalBalance, totalLimit, overall, status, perCard };
}

/** Hex color matching utilization severity */
export function utilizationColor(utilization: number): string {
  if (utilization < 10) return "#7fb069"; // green
  if (utilization < 30) return "#7fb069";
  if (utilization < 50) return "#d4a574"; // amber
  return "#c14545"; // red
}
