"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { unlockUser } from "@/lib/crypto";
import { useUnlock } from "@/hooks/useUnlock";

interface KeyMaterial {
  encryptedDek: string;
  kdfSalt: string;
}

export default function UnlockPrompt() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/dashboard";

  const { setDekKey } = useUnlock();
  const [password, setPassword] = useState("");
  const [keyMaterial, setKeyMaterial] = useState<KeyMaterial | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch wrapped DEK + salt as soon as the page loads
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/keys");
        if (!res.ok) {
          if (res.status === 401) {
            router.push("/login");
            return;
          }
          const data = await res.json();
          setError(data.error || "Could not load encryption keys.");
          setFetching(false);
          return;
        }
        const data = await res.json();
        setKeyMaterial({ encryptedDek: data.encryptedDek, kdfSalt: data.kdfSalt });
      } catch {
        setError("Network error fetching encryption keys.");
      } finally {
        setFetching(false);
      }
    })();
  }, [router]);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!keyMaterial) return;
    setLoading(true);
    setError(null);

    try {
      // Re-derive KEK from password + salt, then unwrap DEK.
      // This is where a wrong password fails — AES-GCM authentication
      // detects the tampering (wrong key = invalid auth tag).
      const dekKey = await unlockUser(
        password,
        keyMaterial.encryptedDek,
        keyMaterial.kdfSalt
      );

      setDekKey(dekKey);
      router.push(next);
    } catch {
      setError("Wrong password. Please try again.");
      setLoading(false);
    }
  }

  return (
    <>
      <div className="eyebrow mb-2 text-warm-300">Unlock</div>
      <h1 className="font-serif text-3xl mb-3">Enter your password</h1>
      <p className="text-sm text-warm-200 mb-6 italic font-serif leading-relaxed">
        Your data is encrypted. We need your password one more time to
        decrypt it in your browser. It won&apos;t leave this device.
      </p>

      {fetching ? (
        <div className="text-warm-200 text-sm">Loading encryption keys…</div>
      ) : !keyMaterial ? (
        <div className="border border-red-900 bg-red-950/30 text-red-300 px-4 py-3 rounded text-sm">
          {error || "Could not load encryption keys."}
        </div>
      ) : (
        <form onSubmit={handleUnlock} className="space-y-5">
          <div>
            <label htmlFor="password" className="eyebrow block mb-2">Password</label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              autoFocus
              disabled={loading}
              className="w-full bg-ink-900 border border-ink-500 rounded px-4 py-3 text-warm-50 disabled:opacity-50"
            />
          </div>

          {error && (
            <div className="border border-red-900 bg-red-950/30 text-red-300 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-warm-300 text-ink-900 py-3 rounded font-semibold uppercase tracking-wider hover:bg-warm-200 transition-colors disabled:opacity-50"
          >
            {loading ? "Deriving key…" : "Unlock"}
          </button>
        </form>
      )}
    </>
  );
}
