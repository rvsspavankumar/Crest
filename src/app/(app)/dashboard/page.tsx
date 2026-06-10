import { auth } from "@/lib/auth";

export default async function DashboardPage() {
  const session = await auth();

  return (
    <div>
      <div className="eyebrow mb-3">Personal Ledger</div>
      <h1 className="font-serif text-4xl md:text-5xl mb-6 tracking-tight">
        Welcome,{" "}
        <span className="italic text-warm-300">
          {session?.user?.name || "climber"}
        </span>
      </h1>

      <div className="surface p-8 mb-8">
        <div className="eyebrow mb-3 text-warm-300">Phase 1 ✓ Complete</div>
        <h2 className="font-serif text-2xl mb-4">Authentication is working.</h2>
        <p className="text-warm-200 leading-relaxed mb-4">
          You&apos;ve successfully signed up, logged in, and reached this protected page.
          Sessions are stored as encrypted JWTs in HTTP-only cookies. Your password is
          hashed with bcrypt (12 rounds) — even with database access, it can&apos;t be reversed.
        </p>
        <p className="text-warm-200 leading-relaxed">
          <strong className="text-warm-50">Next: Phase 2</strong> adds AES-256-GCM encryption so your debt
          data is unreadable to the server. Then Phase 3 brings back the full tracker
          with all your existing features.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card title="Phase 2" subtitle="Coming next">
          Zero-knowledge encryption — your data sealed with a key only you hold.
        </Card>
        <Card title="Phase 3" subtitle="After encryption">
          Full debt tracker — cards, loans, calendar, timeline, payoff projections.
        </Card>
        <Card title="Phase 4" subtitle="Polish">
          TOTP 2FA (Google Authenticator), email verification, encrypted exports.
        </Card>
      </div>
    </div>
  );
}

function Card({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="surface p-5">
      <div className="eyebrow mb-2 text-warm-300">{title}</div>
      <div className="text-xs text-neutral-500 italic font-serif mb-3">{subtitle}</div>
      <p className="text-sm text-warm-200 leading-relaxed">{children}</p>
    </div>
  );
}
