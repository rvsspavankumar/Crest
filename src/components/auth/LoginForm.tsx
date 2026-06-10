"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (res?.error) {
      setError("Invalid email or password");
      setLoading(false);
      return;
    }

    // After successful auth, go to the unlock screen.
    // The unlock screen will fetch the wrapped DEK + salt and prompt
    // the user for their password again to derive the key locally.
    //
    // The "next" param flows through so they end up at the originally
    // requested page after unlocking.
    const unlockUrl = `/unlock?next=${encodeURIComponent(next)}`;
    router.push(unlockUrl);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="email" className="eyebrow block mb-2">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          autoFocus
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
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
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
        {loading ? "Signing in…" : "Sign in"}
      </button>

      <p className="text-sm text-warm-200 text-center pt-2">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-warm-300 hover:underline">
          Sign up
        </Link>
      </p>
    </form>
  );
}
