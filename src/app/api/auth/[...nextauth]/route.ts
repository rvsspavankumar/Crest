// NextAuth route handlers — handles /api/auth/* requests
import { handlers } from "@/lib/auth";
export const { GET, POST } = handlers;

// Force this route to be dynamic — needed because auth uses cookies
export const dynamic = "force-dynamic";
