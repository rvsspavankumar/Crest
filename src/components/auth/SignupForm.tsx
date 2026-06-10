"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";

export default function SignupForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name: name || undefined }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Sign up failed");
        setLoading(false);
        return;
      }

      // Auto-login after signup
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

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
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
          className="w-full bg-ink-900 border border-ink-500 rounded px-4 py-3 text-warm-50"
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
          className="w-full bg-ink-900 border border-ink-500 rounded px-4 py-3 text-warm-50"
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
          className="w-full bg-ink-900 border border-ink-500 rounded px-4 py-3 text-warm-50"
        />
        <p className="text-xs text-neutral-500 mt-2 italic font-serif">
          At least 8 characters. Pick something memorable — in Phase 2, forgetting it means losing your data forever.
        </p>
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
        {loading ? "Creating account…" : "Create account"}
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
