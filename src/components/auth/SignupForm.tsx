"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { provisionNewUser } from "@/lib/crypto";
import { useUnlock } from "@/hooks/useUnlock";

export default function SignupForm() {
  const router = useRouter();
  const { setDekKey } = useUnlock();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [acknowledgedDataLoss, setAcknowledgedDataLoss] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!acknowledgedDataLoss) {
      setError("Please acknowledge the data-loss warning to continue.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      // 1. Provision encryption keys IN THE BROWSER.
      // PBKDF2 with 210k iterations takes ~300-500ms; show a status message.
      setLoadingMsg("Generating encryption keys…");
      const { dekKey, encryptedDek, kdfSalt } = await provisionNewUser(password);

      // 2. Submit signup with wrapped DEK (not the raw key, not the password
      //    in any derived form — only bcrypt-side and the wrapped DEK).
      setLoadingMsg("Creating account…");
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          name: name || undefined,
          encryptedDek,
          kdfSalt,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Sign up failed");
        setLoading(false);
        return;
      }

      // 3. Auto-login. Server returns session JWT cookie.
      setLoadingMsg("Logging you in…");
      const signin = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (signin?.error) {
        setError("Account created but login failed. Please log in manually.");
        setLoading(false);
        return;
      }

      // 4. Store the unwrapped DEK in memory. We already have it from
      //    provisioning — no need to re-derive on signup.
      setDekKey(dekKey);

      // 5. Land them on the dashboard (already unlocked!)
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="name" className="eyebrow block mb-2">
          Name <span className="text-neutral-600 normal-case tracking-normal">(optional)</span>
        </label>
        <input
          id="name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          disabled={loading}
          className="w-full bg-ink-900 border border-ink-500 rounded px-4 py-3 text-warm-50 disabled:opacity-50"
        />
      </div>

      <div>
        <label htmlFor="email" className="eyebrow block mb-2">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          disabled={loading}
          className="w-full bg-ink-900 border border-ink-500 rounded px-4 py-3 text-warm-50 disabled:opacity-50"
        />
      </div>

      <div>
        <label htmlFor="password" className="eyebrow block mb-2">Password</label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          disabled={loading}
          className="w-full bg-ink-900 border border-ink-500 rounded px-4 py-3 text-warm-50 disabled:opacity-50"
        />
        <p className="text-xs text-neutral-500 mt-2 italic font-serif">
          At least 8 characters. We recommend a passphrase — multiple words you'll remember.
        </p>
      </div>

      {/* Zero-knowledge data-loss warning — required acknowledgment */}
      <div className="border border-warm-400 bg-warm-400/5 rounded p-4">
        <div className="flex items-start gap-3">
          <span className="text-warm-300 text-xl leading-none mt-0.5">⚠</span>
          <div className="flex-1">
            <div className="font-semibold text-warm-300 mb-2 text-sm">
              Important: Your password CANNOT be recovered.
            </div>
            <p className="text-xs text-warm-200 leading-relaxed mb-3">
              Crest uses true zero-knowledge encryption. Your debts are sealed with
              a key derived from your password, and we never see that key. If you
              forget your password, your data is permanently lost — there is no
              "forgot password" reset because we genuinely cannot read your data.
              Pick a password you'll remember, and write it down somewhere safe.
            </p>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={acknowledgedDataLoss}
                onChange={(e) => setAcknowledgedDataLoss(e.target.checked)}
                disabled={loading}
                className="mt-0.5"
              />
              <span className="text-xs text-warm-100">
                I understand that if I forget my password, my data will be permanently
                inaccessible.
              </span>
            </label>
          </div>
        </div>
      </div>

      {error && (
        <div className="border border-red-900 bg-red-950/30 text-red-300 px-4 py-3 rounded text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !acknowledgedDataLoss}
        className="w-full bg-warm-300 text-ink-900 py-3 rounded font-semibold uppercase tracking-wider hover:bg-warm-200 transition-colors disabled:opacity-50"
      >
        {loading ? (loadingMsg || "Creating…") : "Create account"}
      </button>

      <p className="text-sm text-warm-200 text-center pt-2">
        Already have an account?{" "}
        <Link href="/login" className="text-warm-300 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
