"use client";

import { useState } from "react";
import { useDebts } from "@/hooks/useDebts";

export default function AddDebtForm({ onClose }: { onClose: () => void }) {
  const { addDebt } = useDebts();
  const [form, setForm] = useState({
    name: "",
    type: "card" as "card" | "loan",
    principal: 0,
    apr: 0,
    minPayment: 0,
    limit: 0,
    dueDay: 15,
    billingCycleDay: "",
    promoEndsAt: "",
    postPromoApr: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await addDebt({
        name: form.name,
        type: form.type,
        principal: form.principal,
        apr: form.apr,
        minPayment: form.minPayment,
        limit: form.type === "card" && form.limit ? form.limit : undefined,
        dueDay: form.dueDay,
        billingCycleDay: form.billingCycleDay ? Number(form.billingCycleDay) : null,
        promoEndsAt: form.promoEndsAt || null,
        postPromoApr: form.postPromoApr ? Number(form.postPromoApr) : null,
      });
      onClose();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-6 z-50">
      <form
        onSubmit={handleSubmit}
        className="surface p-6 max-w-md w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="flex justify-between items-center mb-5">
          <div>
            <div className="eyebrow mb-1">Add a debt</div>
            <h2 className="font-serif text-xl text-warm-50">
              {form.type === "card" ? "New credit card" : "New loan"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-500 text-2xl"
          >
            ×
          </button>
        </div>

        <div className="grid gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setForm({ ...form, type: "card" })}
              className={`flex-1 py-2 text-sm uppercase tracking-wider rounded border ${
                form.type === "card"
                  ? "border-warm-300 text-warm-300 bg-warm-300/10"
                  : "border-ink-500 text-neutral-500"
              }`}
            >
              Credit Card
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, type: "loan" })}
              className={`flex-1 py-2 text-sm uppercase tracking-wider rounded border ${
                form.type === "loan"
                  ? "border-warm-300 text-warm-300 bg-warm-300/10"
                  : "border-ink-500 text-neutral-500"
              }`}
            >
              Loan
            </button>
          </div>

          <Field label="Name" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} />

          <div className="grid grid-cols-2 gap-3">
            <Field label="Balance" type="number" step="0.01" required
              value={form.principal} onChange={(v) => setForm({ ...form, principal: Number(v) })} />
            <Field label="APR %" type="number" step="0.01" required
              value={form.apr} onChange={(v) => setForm({ ...form, apr: Number(v) })} />
            <Field label="Min Payment" type="number" step="0.01" required
              value={form.minPayment} onChange={(v) => setForm({ ...form, minPayment: Number(v) })} />
            <Field label="Due Day" type="number" required
              value={form.dueDay} onChange={(v) => setForm({ ...form, dueDay: Number(v) })} />
          </div>

          {form.type === "card" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Credit Limit" type="number"
                  value={form.limit} onChange={(v) => setForm({ ...form, limit: Number(v) })} />
                <Field label="Cycle Day" type="number"
                  value={form.billingCycleDay} onChange={(v) => setForm({ ...form, billingCycleDay: v })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="0% Promo Ends" type="date"
                  value={form.promoEndsAt} onChange={(v) => setForm({ ...form, promoEndsAt: v })} />
                <Field label="Post-Promo APR %" type="number" step="0.01"
                  value={form.postPromoApr} onChange={(v) => setForm({ ...form, postPromoApr: v })} />
              </div>
            </>
          )}

          {error && (
            <div className="border border-red-900 bg-red-950/30 text-red-300 px-3 py-2 rounded text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy || !form.name || !form.apr}
            className="bg-warm-300 text-ink-900 py-2.5 rounded font-bold uppercase tracking-wider mt-2 disabled:opacity-50"
          >
            {busy ? "Encrypting & saving…" : "Add debt"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  step,
  required,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  step?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="eyebrow text-xs">{label}</span>
      <input
        type={type}
        step={step}
        required={required}
        value={value as string}
        onChange={(e) => onChange(e.target.value)}
        className="bg-ink-900 border border-ink-500 rounded px-3 py-2 text-warm-50 text-sm"
      />
    </label>
  );
}
