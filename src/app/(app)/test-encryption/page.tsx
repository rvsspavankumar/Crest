"use client";

// Encryption smoke test page.
//
// Lets you manually verify the full roundtrip works:
//   1. Type some debt data
//   2. App encrypts with your DEK, POSTs ciphertext to /api/debts
//   3. App refetches all debts (still ciphertext at this layer)
//   4. App decrypts each one and displays the result
//
// If you see your debt name and balance render correctly in the bottom
// list AFTER a network roundtrip, encryption is fully working.

import { useState, useEffect, useCallback } from "react";
import { useUnlock } from "@/hooks/useUnlock";
import { encryptJson, decryptJson, DebtPlaintext } from "@/lib/crypto";

interface DebtRow {
  id: string;
  encryptedPayload: string;
  createdAt: string;
}

interface DecodedRow {
  id: string;
  data: DebtPlaintext;
  cipherPreview: string;
}

export default function TestEncryptionPage() {
  const { dekKey } = useUnlock();
  const [name, setName] = useState("Test Card");
  const [balance, setBalance] = useState(1000);
  const [apr, setApr] = useState(20);
  const [rows, setRows] = useState<DecodedRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!dekKey) return;
    try {
      const res = await fetch("/api/debts");
      const json = await res.json();
      const decoded: DecodedRow[] = [];
      for (const r of json.debts as DebtRow[]) {
        const data = await decryptJson<DebtPlaintext>(dekKey, r.encryptedPayload);
        decoded.push({
          id: r.id,
          data,
          cipherPreview: r.encryptedPayload.slice(0, 40) + "…",
        });
      }
      setRows(decoded);
    } catch (e) {
      setError(String(e));
    }
  }, [dekKey]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function addDebt() {
    if (!dekKey) return;
    setBusy(true);
    setError(null);
    try {
      const debt: DebtPlaintext = {
        name,
        type: "card",
        principal: balance,
        apr,
        minPayment: 25,
        limit: 5000,
        dueDay: 15,
      };
      const ciphertext = await encryptJson(dekKey, debt);
      const res = await fetch("/api/debts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ encryptedPayload: ciphertext }),
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.error || "Server error");
      }
      await refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  async function deleteDebt(id: string) {
    setBusy(true);
    setError(null);
    try {
      await fetch(`/api/debts/${id}`, { method: "DELETE" });
      await refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="eyebrow mb-2">Phase 2 verification</div>
      <h1 className="font-serif text-3xl mb-3">Encryption Roundtrip Test</h1>
      <p className="text-sm text-warm-200 mb-6 italic font-serif leading-relaxed max-w-2xl">
        Every entry below is encrypted in your browser with AES-256-GCM
        before being sent to the server, and decrypted again on the way
        back. The &quot;cipher preview&quot; column shows what the server actually
        stores — gibberish without your key.
      </p>

      <div className="surface p-5 mb-6 max-w-2xl">
        <div className="eyebrow mb-3 text-warm-300">Encrypt a test debt</div>
        <div className="grid md:grid-cols-3 gap-3 mb-4">
          <div>
            <label className="eyebrow block mb-1 text-xs">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-ink-900 border border-ink-500 rounded px-3 py-2 text-warm-50 text-sm"
            />
          </div>
          <div>
            <label className="eyebrow block mb-1 text-xs">Balance</label>
            <input
              type="number"
              value={balance}
              onChange={(e) => setBalance(Number(e.target.value))}
              className="w-full bg-ink-900 border border-ink-500 rounded px-3 py-2 text-warm-50 text-sm"
            />
          </div>
          <div>
            <label className="eyebrow block mb-1 text-xs">APR</label>
            <input
              type="number"
              step="0.01"
              value={apr}
              onChange={(e) => setApr(Number(e.target.value))}
              className="w-full bg-ink-900 border border-ink-500 rounded px-3 py-2 text-warm-50 text-sm"
            />
          </div>
        </div>
        <button
          onClick={addDebt}
          disabled={busy || !dekKey}
          className="bg-warm-300 text-ink-900 px-4 py-2 rounded text-sm font-semibold uppercase tracking-wider disabled:opacity-50"
        >
          {busy ? "Working…" : "Encrypt & save"}
        </button>
      </div>

      {error && (
        <div className="border border-red-900 bg-red-950/30 text-red-300 px-4 py-3 rounded text-sm mb-4 max-w-2xl">
          {error}
        </div>
      )}

      <div className="surface p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="eyebrow text-warm-300">Decrypted debts ({rows.length})</div>
          <button
            onClick={refresh}
            className="text-xs text-warm-200 hover:text-warm-300 uppercase tracking-wider"
          >
            ↻ Refresh
          </button>
        </div>
        {rows.length === 0 ? (
          <p className="text-sm text-neutral-500 italic font-serif">
            None yet. Add one above to see the roundtrip work.
          </p>
        ) : (
          <div className="space-y-3">
            {rows.map((r) => (
              <div
                key={r.id}
                className="border border-ink-600 rounded p-3 grid md:grid-cols-3 gap-3 items-center"
              >
                <div>
                  <div className="text-xs text-neutral-500 mb-0.5">Decrypted</div>
                  <div className="font-semibold text-warm-50">{r.data.name}</div>
                  <div className="text-xs text-warm-200">
                    ${r.data.principal} at {r.data.apr}% APR
                  </div>
                </div>
                <div className="md:col-span-1">
                  <div className="text-xs text-neutral-500 mb-0.5">What server stores</div>
                  <code className="text-[0.65rem] text-neutral-500 break-all">
                    {r.cipherPreview}
                  </code>
                </div>
                <div className="text-right">
                  <button
                    onClick={() => deleteDebt(r.id)}
                    className="text-xs text-red-400 hover:text-red-300 uppercase tracking-wider"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
