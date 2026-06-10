import { Suspense } from "react";
import LoginForm from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <>
      <div className="eyebrow mb-2">Welcome back</div>
      <h1 className="font-serif text-3xl mb-6">Log in</h1>
      <Suspense fallback={<div className="text-warm-200">Loading…</div>}>
        <LoginForm />
      </Suspense>
    </>
  );
}
