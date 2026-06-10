// POST /api/debts — create an encrypted debt entry
// GET  /api/debts — list all encrypted debts for the current user
//
// The server treats the encrypted payload as an opaque string. It never
// decrypts or inspects it. All filtering/sorting that requires content
// (e.g. "highest APR first") happens client-side after decryption.
//
// Per-user isolation: every query is scoped to session.user.id. Even if
// an attacker discovered a debt ID belonging to another user, they
// could not fetch it — the WHERE clause includes userId.

import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createDebtSchema = z.object({
  encryptedPayload: z.string().min(1).max(50_000),
  sortOrder: z.number().int().min(0).max(1000).optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const debts = await prisma.debt.findMany({
    where: { userId: session.user.id },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      encryptedPayload: true,
      sortOrder: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ debts });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createDebtSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const debt = await prisma.debt.create({
    data: {
      userId: session.user.id,
      encryptedPayload: parsed.data.encryptedPayload,
      sortOrder: parsed.data.sortOrder ?? 0,
    },
    select: {
      id: true,
      encryptedPayload: true,
      sortOrder: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ debt }, { status: 201 });
}
