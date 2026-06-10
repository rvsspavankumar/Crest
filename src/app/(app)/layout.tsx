import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import LogoutButton from "@/components/auth/LogoutButton";
import UnlockGuard from "@/components/auth/UnlockGuard";
import TabNav from "@/components/ui/TabNav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-screen">
      <header className="px-6 md:px-10 py-5 border-b border-ink-600 flex justify-between items-center">
        <Link href="/dashboard" className="inline-flex items-center gap-2">
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
            <path d="M2 24 L10 10 L14 16 L19 6 L26 24 Z" stroke="#d4a574" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
            <circle cx="19" cy="6" r="1" fill="#d4a574" />
          </svg>
          <span className="font-serif text-lg tracking-tight text-warm-50">Crest</span>
        </Link>

        <div className="flex items-center gap-4">
          <span className="text-sm text-warm-200 hidden md:inline">
            {session.user.name || session.user.email}
          </span>
          <LogoutButton />
        </div>
      </header>

      <main className="px-6 md:px-10 py-6 max-w-6xl mx-auto">
        <UnlockGuard>
          <TabNav />
          {children}
        </UnlockGuard>
      </main>
    </div>
  );
}
