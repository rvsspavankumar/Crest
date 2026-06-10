import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-ink-600 px-6 md:px-12 py-5 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <MountainLogo />
          <span className="font-serif text-xl tracking-tight text-warm-50">Crest</span>
        </div>
        <nav className="flex items-center gap-4">
          <Link
            href="/login"
            className="text-sm text-warm-200 hover:text-warm-50 transition-colors"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="text-sm bg-warm-300 text-ink-900 px-4 py-2 rounded font-semibold uppercase tracking-wider hover:bg-warm-200 transition-colors"
          >
            Sign up
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="flex-1 px-6 md:px-12 py-20 max-w-5xl mx-auto w-full">
        <div className="eyebrow mb-6">A personal ledger</div>
        <h1 className="font-serif text-5xl md:text-7xl leading-[0.95] tracking-tight text-warm-50 mb-8">
          Climb over the
          <br />
          <span className="italic text-warm-300">debt mountain.</span>
        </h1>
        <p className="text-lg text-warm-200 max-w-xl leading-relaxed mb-12">
          Track every loan and credit card. See exactly when you'll be debt-free.
          Your data is encrypted in your browser, before it ever touches our servers —
          we never see your numbers, only ciphertext.
        </p>

        <div className="flex flex-wrap gap-4">
          <Link
            href="/signup"
            className="bg-warm-300 text-ink-900 px-8 py-3 rounded font-semibold uppercase tracking-wider hover:bg-warm-200 transition-colors"
          >
            Start free
          </Link>
          <Link
            href="/login"
            className="border border-ink-500 text-warm-200 px-8 py-3 rounded font-semibold uppercase tracking-wider hover:border-warm-300 hover:text-warm-300 transition-colors"
          >
            I have an account
          </Link>
        </div>

        {/* Trust strip */}
        <div className="mt-20 grid md:grid-cols-3 gap-8 pt-12 border-t border-ink-600">
          <Trust title="Zero-knowledge" body="Your data is encrypted before it leaves your browser. Even we can't read it." />
          <Trust title="Avalanche & snowball" body="See which debt to attack first to save the most money." />
          <Trust title="No ads, no selling" body="Built as a portfolio project. Your data is yours." />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-ink-600 px-6 md:px-12 py-6 text-xs text-neutral-500 flex justify-between flex-wrap gap-2">
        <span>Crest · A debt repayment ledger</span>
        <span className="italic font-serif">v0.1 · Phase 1</span>
      </footer>
    </main>
  );
}

function Trust({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <div className="eyebrow mb-2 text-warm-300">{title}</div>
      <p className="text-sm text-warm-200 leading-relaxed">{body}</p>
    </div>
  );
}

function MountainLogo() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
      <path
        d="M2 24 L10 10 L14 16 L19 6 L26 24 Z"
        stroke="#d4a574"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="19" cy="6" r="1" fill="#d4a574" />
    </svg>
  );
}
