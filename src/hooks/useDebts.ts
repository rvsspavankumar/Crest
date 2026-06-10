"use client";

// Data layer for debts and payments. Hides encryption from components.
//
// Components call useDebts() and get a list of plaintext Debt objects
// plus mutators (add, update, delete, payDown). All encryption happens
// inside this hook, never in components.

import { useState, useEffect, useCallback, useMemo } from "react";
import { useUnlock } from "@/hooks/useUnlock";
import { encryptJson, decryptJson } from "@/lib/crypto";
import type { DebtPlaintext, PaymentPlaintext } from "@/lib/crypto";
import type { Debt, Payment } from "@/types/debt";
import { monthlyInterest } from "@/lib/domain/interest";
import { ymKeyFromDate } from "@/lib/domain/format";

interface EncryptedDebtRow {
  id: string;
  encryptedPayload: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

interface EncryptedPaymentRow {
  id: string;
  debtId: string;
  encryptedPayload: string;
  createdAt: string;
}

export function useDebts() {
  const { dekKey, isUnlocked } = useUnlock();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initial load
  const reload = useCallback(async () => {
    if (!dekKey) return;
    setLoading(true);
    setError(null);
    try {
      const [dRes, pRes] = await Promise.all([
        fetch("/api/debts"),
        fetch("/api/payments"),
      ]);

      if (!dRes.ok || !pRes.ok) throw new Error("Failed to load data");

      const dJson = await dRes.json();
      const pJson = await pRes.json();

      const decryptedDebts: Debt[] = [];
      for (const row of dJson.debts as EncryptedDebtRow[]) {
        const decoded = await decryptJson<DebtPlaintext>(dekKey, row.encryptedPayload);
        decryptedDebts.push({
          id: row.id,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
          ...decoded,
        });
      }

      const decryptedPayments: Payment[] = [];
      for (const row of pJson.payments as EncryptedPaymentRow[]) {
        const decoded = await decryptJson<PaymentPlaintext>(dekKey, row.encryptedPayload);
        decryptedPayments.push({
          id: row.id,
          debtId: row.debtId,
          createdAt: row.createdAt,
          ...decoded,
        });
      }

      setDebts(decryptedDebts);
      setPayments(decryptedPayments);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [dekKey]);

  useEffect(() => {
    if (isUnlocked) reload();
  }, [isUnlocked, reload]);

  // === Mutators ===

  /** Create a new debt */
  const addDebt = useCallback(
    async (debt: Omit<Debt, "id" | "createdAt" | "updatedAt">) => {
      if (!dekKey) throw new Error("Not unlocked");
      const payload: DebtPlaintext = {
        name: debt.name,
        type: debt.type,
        principal: debt.principal,
        apr: debt.apr,
        minPayment: debt.minPayment,
        limit: debt.limit,
        dueDay: debt.dueDay,
        billingCycleDay: debt.billingCycleDay ?? null,
        promoEndsAt: debt.promoEndsAt ?? null,
        postPromoApr: debt.postPromoApr ?? null,
        payoffPriority: debt.payoffPriority,
        lastInterestMonth: debt.lastInterestMonth ?? null,
        notes: debt.notes,
      };
      const ciphertext = await encryptJson(dekKey, payload);
      const res = await fetch("/api/debts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          encryptedPayload: ciphertext,
          sortOrder: debt.payoffPriority ?? 0,
        }),
      });
      if (!res.ok) throw new Error("Failed to save debt");
      await reload();
    },
    [dekKey, reload]
  );

  /** Update an existing debt with partial fields */
  const updateDebt = useCallback(
    async (id: string, patch: Partial<Debt>) => {
      if (!dekKey) throw new Error("Not unlocked");
      const existing = debts.find((d) => d.id === id);
      if (!existing) throw new Error("Debt not found in local cache");

      const merged: Debt = { ...existing, ...patch };
      const payload: DebtPlaintext = {
        name: merged.name,
        type: merged.type,
        principal: merged.principal,
        apr: merged.apr,
        minPayment: merged.minPayment,
        limit: merged.limit,
        dueDay: merged.dueDay,
        billingCycleDay: merged.billingCycleDay ?? null,
        promoEndsAt: merged.promoEndsAt ?? null,
        postPromoApr: merged.postPromoApr ?? null,
        payoffPriority: merged.payoffPriority,
        lastInterestMonth: merged.lastInterestMonth ?? null,
        notes: merged.notes,
      };

      // Optimistic update — apply locally before the server responds
      setDebts((cur) => cur.map((d) => (d.id === id ? merged : d)));

      const ciphertext = await encryptJson(dekKey, payload);
      const res = await fetch(`/api/debts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ encryptedPayload: ciphertext }),
      });
      if (!res.ok) {
        await reload(); // revert on failure
        throw new Error("Failed to update debt");
      }
    },
    [dekKey, debts, reload]
  );

  /** Delete a debt and its payment history */
  const deleteDebt = useCallback(
    async (id: string) => {
      const res = await fetch(`/api/debts/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete debt");
      await reload();
    },
    [reload]
  );

  /**
   * Log a payment. Applies this month's interest if not yet applied,
   * then deducts the payment from the balance.
   *
   * Mirrors the standalone-app logic from earlier in the project.
   */
  const logPayment = useCallback(
    async (debtId: string, amount: number) => {
      if (!dekKey) throw new Error("Not unlocked");
      const debt = debts.find((d) => d.id === debtId);
      if (!debt) throw new Error("Debt not found");

      const now = new Date();
      const thisMonth = ymKeyFromDate(now);
      let principal = debt.principal;
      let appliedInterest = 0;
      let newLastInterestMonth = debt.lastInterestMonth ?? null;

      // Apply this month's interest once (idempotent per month)
      if (debt.lastInterestMonth !== thisMonth) {
        appliedInterest = monthlyInterest(principal, debt.apr);
        principal += appliedInterest;
        newLastInterestMonth = thisMonth;
      }

      const principalReduction = Math.min(amount, principal);
      const newPrincipal = Math.max(0, principal - principalReduction);

      // Encrypt + save the payment record
      const paymentPayload: PaymentPlaintext = {
        amount,
        interest: appliedInterest,
        principalReduction,
        balanceAfter: newPrincipal,
        date: now.toISOString(),
      };
      const pCt = await encryptJson(dekKey, paymentPayload);
      const pRes = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ debtId, encryptedPayload: pCt }),
      });
      if (!pRes.ok) throw new Error("Failed to save payment");

      // Update the debt's balance + lastInterestMonth
      await updateDebt(debtId, {
        principal: newPrincipal,
        lastInterestMonth: newLastInterestMonth,
      });

      await reload();
    },
    [dekKey, debts, updateDebt, reload]
  );

  /** Manually apply this month's interest (useful when statement arrives) */
  const applyInterest = useCallback(
    async (debtId: string) => {
      if (!dekKey) throw new Error("Not unlocked");
      const debt = debts.find((d) => d.id === debtId);
      if (!debt) throw new Error("Debt not found");

      const now = new Date();
      const interest = monthlyInterest(debt.principal, debt.apr);
      const newPrincipal = debt.principal + interest;

      const paymentPayload: PaymentPlaintext = {
        amount: 0,
        interest,
        principalReduction: 0,
        balanceAfter: newPrincipal,
        date: now.toISOString(),
        isInterestOnly: true,
      };
      const pCt = await encryptJson(dekKey, paymentPayload);
      const pRes = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ debtId, encryptedPayload: pCt }),
      });
      if (!pRes.ok) throw new Error("Failed to log interest");

      await updateDebt(debtId, {
        principal: newPrincipal,
        lastInterestMonth: ymKeyFromDate(now),
      });

      await reload();
    },
    [dekKey, debts, updateDebt, reload]
  );

  // Convenience selectors
  const cards = useMemo(() => debts.filter((d) => d.type === "card"), [debts]);
  const loans = useMemo(() => debts.filter((d) => d.type === "loan"), [debts]);

  const paymentsByMonth = useMemo(() => {
    const map: Record<string, Payment[]> = {};
    for (const p of payments) {
      const key = ymKeyFromDate(new Date(p.date));
      (map[key] ??= []).push(p);
    }
    return map;
  }, [payments]);

  return {
    debts,
    cards,
    loans,
    payments,
    paymentsByMonth,
    loading,
    error,
    reload,
    addDebt,
    updateDebt,
    deleteDebt,
    logPayment,
    applyInterest,
  };
}
