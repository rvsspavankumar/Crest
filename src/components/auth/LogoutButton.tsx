"use client";

import { signOut } from "next-auth/react";

export default function LogoutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="text-xs uppercase tracking-wider text-warm-200 hover:text-warm-300 border border-ink-500 px-3 py-2 rounded transition-colors"
    >
      Log out
    </button>
  );
}
