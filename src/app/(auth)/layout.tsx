import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex flex-col">
      <header className="px-6 py-5 border-b border-ink-600">
        <Link href="/" className="inline-flex items-center gap-2">
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
            <path
              d="M2 24 L10 10 L14 16 L19 6 L26 24 Z"
              stroke="#d4a574"
              strokeWidth="1.5"
              strokeLinejoin="round"
              fill="none"
            />
            <circle cx="19" cy="6" r="1" fill="#d4a574" />
          </svg>
          <span className="font-serif text-lg tracking-tight text-warm-50">Crest</span>
        </Link>
      </header>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md surface p-8">{children}</div>
      </div>
    </main>
  );
}
