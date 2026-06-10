// GET /api/keys
//
// After login, the client calls this to fetch the user's wrapped DEK
// and KDF salt. The user then enters their password client-side to
// derive the KEK and unwrap the DEK.
//
// Security notes:
//   - This endpoint requires an active session (auth check)
//   - The returned material is useless without the user's password
//   - We do NOT return the bcrypt hash or any other secret
//   - The wrapped DEK contains an auth tag, so a wrong password
//     produces a verifiable failure (not just garbage data)

import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { encryptedDek: true, kdfSalt: true },
  });

  if (!user || !user.encryptedDek || !user.kdfSalt) {
    // This shouldn't happen for users who signed up via /api/signup
    // (which always provisions keys). It could happen for accounts
    // created via OAuth (future) before they've initialized encryption.
    return NextResponse.json(
      { error: "No encryption material on file. Re-create your account or contact support." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    encryptedDek: user.encryptedDek,
    kdfSalt: user.kdfSalt,
  });
}
