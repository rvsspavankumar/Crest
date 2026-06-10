"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/cards", label: "Cards" },
  { href: "/loans", label: "Loans" },
  { href: "/calendar", label: "Calendar" },
  { href: "/timeline", label: "Timeline" },
  { href: "/history", label: "History" },
];

export default function TabNav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 mb-6 border-b border-ink-600 overflow-x-auto">
      {tabs.map((t) => {
        const active = pathname === t.href || pathname.startsWith(t.href + "/");
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`px-4 py-3 text-xs uppercase tracking-[0.1em] font-medium border-b-2 -mb-px whitespace-nowrap transition-colors ${
              active
                ? "border-warm-300 text-warm-300"
                : "border-transparent text-neutral-500 hover:text-warm-200"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
