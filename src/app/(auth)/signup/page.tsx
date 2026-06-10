import SignupForm from "@/components/auth/SignupForm";

export default function SignupPage() {
  return (
    <>
      <div className="eyebrow mb-2">Create your account</div>
      <h1 className="font-serif text-3xl mb-2">Start climbing.</h1>
      <p className="text-sm text-warm-200 mb-6 italic font-serif">
        Sign up free. Your data is yours alone — encrypted client-side in Phase 2.
      </p>
      <SignupForm />
    </>
  );
}
