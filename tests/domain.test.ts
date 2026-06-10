import { describe, it, expect } from "vitest";
import {
  monthlyInterest,
  monthsToPayoff,
  isNegativeAmortization,
  formatPayoffDuration,
} from "../src/lib/domain/interest";
import { computeUtilization } from "../src/lib/domain/utilization";
import { simulatePayoff } from "../src/lib/domain/payoff";
import type { Debt } from "../src/types/debt";

describe("interest math", () => {
  it("computes monthly interest", () => {
    expect(monthlyInterest(1000, 12)).toBe(10); // 12%/12 = 1%
    expect(monthlyInterest(0, 25)).toBe(0);
    expect(monthlyInterest(1000, 0)).toBe(0);
  });

  it("computes months to payoff", () => {
    // $1200 at 0% APR paying $100/mo = 12 months
    expect(monthsToPayoff(1200, 0, 100)).toBe(12);
    // Payment less than monthly interest = infinity
    expect(monthsToPayoff(10000, 30, 10)).toBe(Infinity);
    // Done at 0 balance
    expect(monthsToPayoff(0, 25, 100)).toBe(0);
  });

  it("detects negative amortization", () => {
    expect(isNegativeAmortization(64646, 9.65, 448)).toBe(true); // doesn't cover ~$520 monthly interest
    expect(isNegativeAmortization(1000, 20, 50)).toBe(false); // $50 > $16.67 monthly interest
  });

  it("formats durations", () => {
    expect(formatPayoffDuration(0)).toBe("Done");
    expect(formatPayoffDuration(5)).toBe("5m");
    expect(formatPayoffDuration(12)).toBe("1y");
    expect(formatPayoffDuration(15)).toBe("1y 3m");
    expect(formatPayoffDuration(Infinity)).toBe("∞");
  });
});

describe("utilization", () => {
  it("computes overall + per-card utilization", () => {
    const debts: Debt[] = [
      { id: "1", name: "Card A", type: "card", principal: 500, apr: 20, minPayment: 25, limit: 2000, dueDay: 15 },
      { id: "2", name: "Card B", type: "card", principal: 250, apr: 18, minPayment: 25, limit: 1000, dueDay: 10 },
      { id: "3", name: "Loan", type: "loan", principal: 10000, apr: 8, minPayment: 100, dueDay: 1 },
    ];
    const summary = computeUtilization(debts);
    expect(summary.totalBalance).toBe(750);
    expect(summary.totalLimit).toBe(3000);
    expect(summary.overall).toBeCloseTo(25);
    expect(summary.status).toBe("Healthy");
    expect(summary.perCard).toHaveLength(2); // loan excluded
  });
});

describe("payoff simulation", () => {
  it("kills debts in avalanche order (highest APR first)", () => {
    const debts: Debt[] = [
      { id: "low", name: "Low APR", type: "card", principal: 1000, apr: 5, minPayment: 25, dueDay: 1 },
      { id: "high", name: "High APR", type: "card", principal: 1000, apr: 25, minPayment: 25, dueDay: 1 },
    ];
    const result = simulatePayoff(debts, 500, "avalanche");
    const highIdx = result.debts.find((d) => d.id === "high")!.paidOffMonth!;
    const lowIdx = result.debts.find((d) => d.id === "low")!.paidOffMonth!;
    expect(highIdx).toBeLessThan(lowIdx);
  });

  it("kills debts in snowball order (smallest balance first)", () => {
    const debts: Debt[] = [
      { id: "big", name: "Big", type: "loan", principal: 5000, apr: 25, minPayment: 100, dueDay: 1 },
      { id: "small", name: "Small", type: "card", principal: 500, apr: 5, minPayment: 25, dueDay: 1 },
    ];
    const result = simulatePayoff(debts, 200, "snowball");
    const smallIdx = result.debts.find((d) => d.id === "small")!.paidOffMonth!;
    const bigIdx = result.debts.find((d) => d.id === "big")!.paidOffMonth!;
    expect(smallIdx).toBeLessThan(bigIdx);
  });

  it("accumulates interest over time", () => {
    const debts: Debt[] = [
      { id: "1", name: "Test", type: "loan", principal: 10000, apr: 12, minPayment: 200, dueDay: 1 },
    ];
    const result = simulatePayoff(debts, 0, "avalanche");
    expect(result.totalInterestPaid).toBeGreaterThan(0);
    expect(result.payoffMonth).toBeGreaterThan(50); // takes years at min payment
  });
});
