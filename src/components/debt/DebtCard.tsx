"use client";

import { useState } from "react";
import { fmt, fmtShort, getDaySuffix, ymKeyFromDate } from "@/lib/domain/format";
import {
  monthlyInterest,
  monthsToPayoff,
  formatPayoffDuration,
  isNegativeAmortization,
} from "@/lib/domain/interest";
import type { Debt, Payment } from "@/types/debt";
import { useDebts } from "@/hooks/useDebts";

interface Props {
  debt: Debt;
  priority: number;
  payments: Payment[];
  paymentsByMonth: Record<string, Payment[]>;
  showSettings?: boolean;
  focused?: boolean;
}

export default function DebtCard({
  debt,
  priority,
  payments,
  paymentsByMonth,
  showSettings,
  focused,
}: Props) {
  const { updateDebt, deleteDebt, logPayment, applyInterest } = useDebts();
  const [paymentInput, setPaymentInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState(false);
  const [editForm, setEditForm] = useState({
    name: debt.name,
    principal: debt.principal,
    apr: debt.apr,
    minPayment: debt.minPayment,
    limit: debt.limit ?? 0,
    dueDay: debt.dueDay,
    billingCycleDay: debt.billingCycleDay ?? "",
    promoEndsAt: debt.promoEndsAt ?? "",
    postPromoApr: debt.postPromoApr ?? 0,
  });

  const accruing = monthlyInterest(debt.principal, debt.apr);
  const months = monthsToPayoff(debt.principal, debt.apr, debt.minPayment);
  const paid = payments
    .filter((p) => p.debtId === debt.id && !p.isInterestOnly)
    .reduce((s, p) => s + p.amount, 0);
  const isPaid = debt.principal <= 0.01;
  const isZero = debt.principal === 0 && debt.type === "card";
  const today = new Date();
  const thisMonth = ymKeyFromDate(today);
  const paidThisMonth = (paymentsByMonth[thisMonth] || []).some(
    (p) => p.debtId === debt.id && !p.isInterestOnly
  );
  const interestAppliedThisMonth = debt.lastInterestMonth === thisMonth;
  const negAmort = !isPaid && isNegativeAmortization(debt.principal, debt.apr, debt.minPayment);

  const utilization =
    debt.type === "card" && debt.limit && debt.limit > 0
      ? (debt.principal / debt.limit) * 100
      : null;

  async function handlePay() {
    const amt = parseFloat(paymentInput);
    if (!amt || amt <= 0) return;
    setBusy(true);
    try {
      await logPayment(debt.id, amt);
      setPaymentInput("");
    } catch (e) {
      alert(`Payment failed: ${e}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleApplyInterest() {
    if (!confirm(`Apply ${fmt(accruing)} interest to ${debt.name}?`)) return;
    setBusy(true);
    try {
      await applyInterest(debt.id);
    } catch (e) {
      alert(`Failed: ${e}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveEdit() {
    setBusy(true);
    try {
      await updateDebt(debt.id, {
        name: editForm.name,
        principal: editForm.principal,
        apr: editForm.apr,
        minPayment: editForm.minPayment,
        limit: editForm.limit || undefined,
        dueDay: editForm.dueDay,
        billingCycleDay: editForm.billingCycleDay
          ? Number(editForm.billingCycleDay)
          : null,
        promoEndsAt: editForm.promoEndsAt || null,
        postPromoApr: editForm.postPromoApr || null,
      });
      setEdit(false);
    } catch (e) {
      alert(`Update failed: ${e}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!confirm(`Delete ${debt.name} permanently? This also deletes its payment history.`)) return;
    setBusy(true);
    try {
      await deleteDebt(debt.id);
    } catch (e) {
      alert(`Delete failed: ${e}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article
      className="surface p-6 relative"
      style={{ opacity: isZero ? 0.55 : isPaid ? 0.5 : 1 }}
    >
      {/* Header */}
      <div className="flex justify-between items-start gap-4 mb-5">
        <div className="flex-1 min-w-0">
          <div className="text-[0.65rem] uppercase tracking-[0.15em] text-neutral-500 font-medium mb-1">
            {debt.type === "card" ? "Card" : "Loan"} · Priority {priority}
            {focused && !isPaid && !isZero && (
              <span className="text-warm-300 font-bold"> · FOCUS</span>
            )}
            {paidThisMonth && !isPaid && (
              <span className="text-good font-bold"> · ✓ THIS MONTH</span>
            )}
          </div>
          {edit || showSettings ? (
            <input
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              className="w-full bg-ink-900 border border-ink-500 rounded px-2 py-1 font-serif text-lg font-semibold text-warm-50 max-w-xs"
            />
          ) : (
            <h2 className="font-serif text-2xl font-semibold text-warm-50 tracking-tight">
              {debt.name}
            </h2>
          )}
        </div>
        <div className="text-warm-300 font-serif italic text-sm px-2.5 py-1 border border-warm-400/20 rounded whitespace-nowrap">
          {debt.apr === 0 ? "0% promo" : `${debt.apr.toFixed(2)}% APR`}
        </div>
      </div>

      {edit ? (
        // === EDIT MODE ===
        <div className="grid grid-cols-2 gap-3">
          <Field
            label="Balance"
            type="number"
            step="0.01"
            value={editForm.principal}
            onChange={(v) => setEditForm({ ...editForm, principal: Number(v) })}
          />
          <Field
            label="APR %"
            type="number"
            step="0.01"
            value={editForm.apr}
            onChange={(v) => setEditForm({ ...editForm, apr: Number(v) })}
          />
          <Field
            label="Min Payment"
            type="number"
            step="0.01"
            value={editForm.minPayment}
            onChange={(v) => setEditForm({ ...editForm, minPayment: Number(v) })}
          />
          {debt.type === "card" && (
            <Field
              label="Limit"
              type="number"
              value={editForm.limit}
              onChange={(v) => setEditForm({ ...editForm, limit: Number(v) })}
            />
          )}
          <Field
            label="Due Day"
            type="number"
            value={editForm.dueDay}
            onChange={(v) => setEditForm({ ...editForm, dueDay: Number(v) })}
          />
          {debt.type === "card" && (
            <>
              <Field
                label="Cycle Day"
                type="number"
                value={editForm.billingCycleDay}
                onChange={(v) => setEditForm({ ...editForm, billingCycleDay: v })}
              />
              <Field
                label="Promo Ends (YYYY-MM-DD)"
                type="date"
                value={editForm.promoEndsAt}
                onChange={(v) => setEditForm({ ...editForm, promoEndsAt: v })}
              />
              <Field
                label="Post-Promo APR %"
                type="number"
                step="0.01"
                value={editForm.postPromoApr}
                onChange={(v) => setEditForm({ ...editForm, postPromoApr: Number(v) })}
              />
            </>
          )}
          <div className="col-span-2 flex gap-2 pt-2">
            <button
              onClick={handleSaveEdit}
              disabled={busy}
              className="bg-warm-300 text-ink-900 px-4 py-2 rounded text-sm font-semibold uppercase tracking-wider disabled:opacity-50"
            >
              Save
            </button>
            <button
              onClick={() => setEdit(false)}
              className="border border-ink-500 text-warm-200 px-4 py-2 rounded text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={busy}
              className="ml-auto text-bad text-xs uppercase tracking-wider hover:underline"
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* === VIEW MODE === */}
          <div className="flex justify-between items-baseline py-4 border-y border-ink-600 mb-3">
            <span className="eyebrow">Current Balance</span>
            <span className="font-serif text-3xl font-medium text-warm-50">
              {fmt(debt.principal)}
            </span>
          </div>

          {debt.type === "card" && debt.limit && debt.limit > 0 && (
            <div className="mb-4">
              <div className="h-1 bg-ink-900 rounded overflow-hidden mb-1.5">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.min(utilization ?? 0, 100)}%`,
                    background:
                      (utilization ?? 0) < 30
                        ? "#7fb069"
                        : (utilization ?? 0) < 50
                        ? "#d4a574"
                        : "#c14545",
                  }}
                />
              </div>
              <div className="text-xs text-warm-200 flex gap-2">
                <span>{utilization?.toFixed(0)}% of {fmtShort(debt.limit)}</span>
                <span className="text-neutral-500">
                  · {fmtShort(debt.limit - debt.principal)} available
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 mb-5">
            <Detail label="Min Payment" value={fmt(debt.minPayment)} />
            <Detail
              label="Due"
              value={`${debt.dueDay}${getDaySuffix(debt.dueDay)}`}
            />
            <Detail
              label="Interest / mo"
              value={debt.apr === 0 ? "$0.00 (promo)" : fmt(accruing)}
            />
            <Detail label="Paid so far" value={fmt(paid)} />
            <Detail
              label="Interest status"
              value={interestAppliedThisMonth ? "✓ This month" : "Pending"}
            />
            <Detail label="At min only" value={formatPayoffDuration(months)} />
          </div>

          {negAmort && !isPaid && (
            <div className="text-xs text-bad bg-bad/10 border border-bad/30 rounded px-3 py-2 mb-4">
              ⚠ Negative amortization: min payment doesn&apos;t cover monthly interest.
              Balance will grow over time.
            </div>
          )}

          {!isPaid && !isZero && (
            <div className="pt-4 border-t border-ink-600">
              <div className="text-sm text-warm-100 mb-2">
                Log payment{" "}
                <span className="text-neutral-500">
                  (min: {fmt(debt.minPayment)})
                </span>
              </div>

              <div className="flex gap-2 mb-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 font-serif">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    placeholder={debt.minPayment.toFixed(2)}
                    value={paymentInput}
                    onChange={(e) => setPaymentInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handlePay()}
                    disabled={busy}
                    className="w-full bg-ink-900 border border-ink-500 rounded pl-7 pr-3 py-2.5 text-warm-50 disabled:opacity-50"
                  />
                </div>
                <button
                  onClick={handlePay}
                  disabled={busy || !paymentInput}
                  className="bg-warm-300 text-ink-900 px-5 rounded text-sm font-bold uppercase tracking-wider disabled:opacity-50"
                >
                  Pay
                </button>
              </div>

              <div className="flex gap-1.5 flex-wrap">
                {[
                  { label: "Min", value: debt.minPayment },
                  { label: "+$50", value: debt.minPayment + 50 },
                  { label: "+$100", value: debt.minPayment + 100 },
                ].map((q) => (
                  <button
                    key={q.label}
                    onClick={() => setPaymentInput(q.value.toFixed(2))}
                    className="border border-ink-600 text-neutral-500 px-2.5 py-1 text-xs rounded hover:border-warm-300 hover:text-warm-300"
                  >
                    {q.label}
                  </button>
                ))}
                <button
                  onClick={() => setPaymentInput(debt.principal.toFixed(2))}
                  className="border border-ink-600 text-neutral-500 px-2.5 py-1 text-xs rounded hover:border-warm-300 hover:text-warm-300"
                >
                  Full {fmtShort(debt.principal)}
                </button>
                <button
                  onClick={handleApplyInterest}
                  disabled={busy}
                  className="ml-auto border border-bad/30 text-bad/70 px-2.5 py-1 text-xs rounded hover:border-bad hover:text-bad"
                  title="Manually apply this month's interest"
                >
                  ⟳ Apply Interest
                </button>
              </div>

              {paymentInput && parseFloat(paymentInput) > 0 && (
                <div className="mt-3 text-xs text-warm-200 flex flex-wrap gap-2 px-3 py-2 bg-ink-900 border border-ink-700 rounded">
                  {(() => {
                    const amt = parseFloat(paymentInput);
                    const willAccrueInt = !interestAppliedThisMonth ? accruing : 0;
                    const balanceAfterInt = debt.principal + willAccrueInt;
                    const newBalance = Math.max(0, balanceAfterInt - amt);
                    return (
                      <>
                        {willAccrueInt > 0 && (
                          <>
                            <span className="text-bad">
                              +{fmt(willAccrueInt)} interest
                            </span>
                            <span>·</span>
                          </>
                        )}
                        <span className="text-good">
                          -{fmt(Math.min(amt, balanceAfterInt))} payment
                        </span>
                        <span>·</span>
                        <span>New: {fmt(newBalance)}</span>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {isPaid && !isZero && (
            <div className="text-center py-4 text-good font-serif text-xl italic border-t border-ink-600">
              ✓ Paid Off
            </div>
          )}
          {isZero && (
            <div className="text-center py-3 text-neutral-500 font-serif italic border-t border-ink-600 text-sm">
              No balance — available for purchases
            </div>
          )}

          <button
            onClick={() => setEdit(true)}
            className="absolute top-4 right-4 text-xs text-neutral-500 uppercase tracking-wider hover:text-warm-300"
          >
            Edit
          </button>
        </>
      )}
    </article>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[0.6rem] uppercase tracking-[0.15em] text-neutral-500 mb-0.5">
        {label}
      </div>
      <div className="text-sm text-warm-100 font-medium">{value}</div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  step,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  step?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="eyebrow text-xs">{label}</span>
      <input
        type={type}
        step={step}
        value={value as string}
        onChange={(e) => onChange(e.target.value)}
        className="bg-ink-900 border border-ink-500 rounded px-2 py-1.5 text-warm-50 text-sm"
      />
    </label>
  );
}
